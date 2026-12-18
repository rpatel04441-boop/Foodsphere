package com.foodsphere.service;

import com.foodsphere.dto.OrderDtos.PaymentDto;
import com.foodsphere.dto.OrderDtos.ProcessPaymentRequest;
import com.foodsphere.entity.*;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.CustomerRepository;
import com.foodsphere.repository.OrderRepository;
import com.foodsphere.repository.PaymentRepository;
import com.foodsphere.repository.UserRepository;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class PaymentService {

    private static final Pattern UNMASKED_CARD_PATTERN = Pattern.compile(".*\\b\\d{12,19}\\b.*");

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;
    private final SettingService settingService;
    private final AuditLogService auditLogService;

    public PaymentService(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            CustomerRepository customerRepository,
            UserRepository userRepository,
            OrderService orderService,
            SettingService settingService,
            AuditLogService auditLogService) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.settingService = settingService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<PaymentDto> searchPayments(PaymentMethod method, PaymentStatus status,
                                           LocalDate startDate, LocalDate endDate, Pageable pageable) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;
        return paymentRepository.searchPayments(method, status, start, end, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public PaymentDto getPayment(Long id) {
        return toDto(paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found: " + id)));
    }

    public record PaymentExecutionResult(PaymentDto payment, boolean replayed) {}

    @Transactional
    public PaymentDto processPayment(ProcessPaymentRequest req, String actorUsername) {
        return processPaymentWithStatus(req, null, actorUsername).payment();
    }

    @Transactional
    public PaymentExecutionResult processPaymentWithStatus(
            ProcessPaymentRequest req, String headerIdempotencyKey, String actorUsername) {
        String effectiveKey = normalizeIdempotencyKey(headerIdempotencyKey, req.idempotencyKey());
        Order order = orderRepository.findByIdForUpdate(req.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + req.orderId()));

        if (effectiveKey != null) {
            Optional<Payment> existingByKey = paymentRepository.findByIdempotencyKey(effectiveKey);
            if (existingByKey.isPresent()) {
                Payment existing = existingByKey.get();
                if (!existing.getOrder().getId().equals(order.getId())) {
                    throw new BadRequestException("Idempotency key has already been used for another order");
                }
                return new PaymentExecutionResult(toDto(existing), true);
            }
        }

        Optional<Payment> existingOrderPayment = paymentRepository.findByOrderId(order.getId());
        if (existingOrderPayment.isPresent()) {
            Payment existing = existingOrderPayment.get();
            if (effectiveKey != null && effectiveKey.equals(existing.getIdempotencyKey())) {
                return new PaymentExecutionResult(toDto(existing), true);
            }
            throw new DuplicateResourceException("Order " + order.getOrderNumber() + " already has a billed invoice. Duplicate billing prevented.");
        }
        if (paymentRepository.existsByOrderIdAndPaymentStatus(order.getId(), PaymentStatus.PAID)) {
            throw new DuplicateResourceException("Order " + order.getOrderNumber() + " already has a billed invoice. Duplicate billing prevented.");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot process payment for a cancelled order");
        }

        if (req.transactionReference() != null && UNMASKED_CARD_PATTERN.matcher(req.transactionReference()).matches()) {
            throw new BadRequestException("Sensitive full card numbers must never be stored. Provide masked last 4 digits or approval reference.");
        }

        if (req.discountPercent() != null) {
            orderService.recalculateTotals(order, req.discountPercent(), settingService.getGstRate());
            orderRepository.save(order);
        }

        Payment payment = new Payment();
        payment.setInvoiceNumber(generateInvoiceNumber());
        payment.setOrder(order);
        payment.setPaymentMethod(req.paymentMethod());
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setSubtotal(order.getSubtotal());
        payment.setDiscountAmount(order.getDiscountAmount());
        payment.setTaxRate(order.getTaxRate());
        payment.setTaxAmount(order.getTaxAmount());
        payment.setAmountPaid(order.getGrandTotal());
        payment.setPaidAt(LocalDateTime.now());
        payment.setTransactionReference(buildSafeReference(req.paymentMethod(), req.transactionReference()));
        payment.setIdempotencyKey(effectiveKey);

        if (actorUsername != null) {
            userRepository.findByUsername(actorUsername).ifPresent(payment::setProcessedBy);
        }

        Payment saved = paymentRepository.save(payment);

        if (order.getCustomer() != null) {
            Customer customer = order.getCustomer();
            customer.setTotalOrders(customer.getTotalOrders() + 1);
            customer.setTotalSpent(customer.getTotalSpent().add(order.getGrandTotal()));
            int pointsPer100 = settingService.getLoyaltyPointsPer100();
            int earned = order.getGrandTotal()
                    .divide(new BigDecimal("100"), 0, RoundingMode.FLOOR)
                    .intValue() * pointsPer100;
            customer.setLoyaltyPoints(customer.getLoyaltyPoints() + earned);
            customerRepository.save(customer);
        }

        orderService.completeOrderInternal(order, actorUsername);
        auditLogService.log(actorUsername, "PROCESS_PAYMENT", "PAYMENT", String.valueOf(saved.getId()),
                saved.getInvoiceNumber() + " method=" + saved.getPaymentMethod() + " amount=" + saved.getAmountPaid());

        return new PaymentExecutionResult(toDto(saved), false);
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found: " + paymentId));
        Order order = payment.getOrder();
        Map<String, String> settings = settingService.getPublicSettings();
        String restaurantName = settings.getOrDefault("restaurant_name", "FoodSphere Kitchen & Bistro");
        String tagline = settings.getOrDefault("restaurant_tagline", "Smarter Dining. Better Management.");
        String address = settings.getOrDefault("restaurant_address", "Bengaluru, India");
        String phone = settings.getOrDefault("restaurant_phone", "+91 80 4123 9876");
        String gstin = settings.getOrDefault("restaurant_gstin", "29AABCF1234D1Z5");
        String currency = settings.getOrDefault("currency_symbol", "INR ");
        String pdfCurrency = "₹".equals(currency) ? "Rs. " : currency + " ";

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Color navy = new Color(16, 29, 50);
            Color orange = new Color(245, 158, 11);
            Color slate = new Color(100, 116, 139);
            Color lightBg = new Color(248, 250, 252);

            Font brandFont = new Font(Font.HELVETICA, 20, Font.BOLD, Color.WHITE);
            Font tagFont = new Font(Font.HELVETICA, 10, Font.ITALIC, orange);
            Font whiteSmall = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.LIGHT_GRAY);
            Font h2Font = new Font(Font.HELVETICA, 13, Font.BOLD, navy);
            Font boldFont = new Font(Font.HELVETICA, 10, Font.BOLD, navy);
            Font bodyFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(30, 41, 59));
            Font mutedFont = new Font(Font.HELVETICA, 9, Font.NORMAL, slate);

            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{60f, 40f});

            PdfPCell leftHeader = new PdfPCell();
            leftHeader.setBackgroundColor(navy);
            leftHeader.setBorder(Rectangle.NO_BORDER);
            leftHeader.setPadding(16);
            leftHeader.addElement(new Paragraph("FoodSphere", brandFont));
            leftHeader.addElement(new Paragraph(tagline, tagFont));
            leftHeader.addElement(new Paragraph(restaurantName + " | " + address, whiteSmall));
            leftHeader.addElement(new Paragraph("Tel: " + phone + " | GSTIN: " + gstin, whiteSmall));

            PdfPCell rightHeader = new PdfPCell();
            rightHeader.setBackgroundColor(navy);
            rightHeader.setBorder(Rectangle.NO_BORDER);
            rightHeader.setPadding(16);
            rightHeader.setHorizontalAlignment(Element.ALIGN_RIGHT);
            Paragraph invTitle = new Paragraph("TAX INVOICE", new Font(Font.HELVETICA, 16, Font.BOLD, orange));
            invTitle.setAlignment(Element.ALIGN_RIGHT);
            Paragraph invNo = new Paragraph(payment.getInvoiceNumber(), new Font(Font.HELVETICA, 11, Font.BOLD, Color.WHITE));
            invNo.setAlignment(Element.ALIGN_RIGHT);
            Paragraph invDate = new Paragraph("Date: " + payment.getPaidAt().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm")), whiteSmall);
            invDate.setAlignment(Element.ALIGN_RIGHT);
            rightHeader.addElement(invTitle);
            rightHeader.addElement(invNo);
            rightHeader.addElement(invDate);

            header.addCell(leftHeader);
            header.addCell(rightHeader);
            doc.add(header);
            doc.add(Chunk.NEWLINE);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidthPercentage(100);
            PdfPCell custCell = new PdfPCell();
            custCell.setBorder(Rectangle.NO_BORDER);
            custCell.setBackgroundColor(lightBg);
            custCell.setPadding(10);
            custCell.addElement(new Paragraph("Billed To:", boldFont));
            custCell.addElement(new Paragraph(order.getCustomer() != null ? order.getCustomer().getFullName() : "Walk-in Guest", bodyFont));
            if (order.getCustomer() != null && order.getCustomer().getPhone() != null) {
                custCell.addElement(new Paragraph("Phone: " + order.getCustomer().getPhone(), mutedFont));
            }

            PdfPCell ordCell = new PdfPCell();
            ordCell.setBorder(Rectangle.NO_BORDER);
            ordCell.setBackgroundColor(lightBg);
            ordCell.setPadding(10);
            ordCell.addElement(new Paragraph("Order Details:", boldFont));
            ordCell.addElement(new Paragraph("Order #: " + order.getOrderNumber() + " (" + order.getOrderType() + ")", bodyFont));
            ordCell.addElement(new Paragraph("Payment: " + payment.getPaymentMethod() + " | Ref: " + payment.getTransactionReference(), mutedFont));
            if (order.getTable() != null) {
                ordCell.addElement(new Paragraph("Table: " + order.getTable().getTableNumber(), mutedFont));
            }

            meta.addCell(custCell);
            meta.addCell(ordCell);
            doc.add(meta);
            doc.add(Chunk.NEWLINE);

            PdfPTable table = new PdfPTable(4);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{48f, 12f, 20f, 20f});
            addHeaderCell(table, "Item Description", navy);
            addHeaderCell(table, "Qty", navy);
            addHeaderCell(table, "Unit Price", navy);
            addHeaderCell(table, "Line Total", navy);

            for (OrderItem item : order.getItems()) {
                table.addCell(cell(item.getItemName(), bodyFont, Element.ALIGN_LEFT));
                table.addCell(cell(String.valueOf(item.getQuantity()), bodyFont, Element.ALIGN_CENTER));
                table.addCell(cell(pdfCurrency + item.getUnitPrice(), bodyFont, Element.ALIGN_RIGHT));
                table.addCell(cell(pdfCurrency + item.getLineTotal(), bodyFont, Element.ALIGN_RIGHT));
            }
            doc.add(table);
            doc.add(Chunk.NEWLINE);

            PdfPTable totals = new PdfPTable(2);
            totals.setWidthPercentage(45);
            totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
            addTotalRow(totals, "Subtotal", pdfCurrency + payment.getSubtotal(), bodyFont);
            addTotalRow(totals, "Discount", "-" + pdfCurrency + payment.getDiscountAmount(), bodyFont);
            addTotalRow(totals, "GST (" + payment.getTaxRate() + "%)", pdfCurrency + payment.getTaxAmount(), bodyFont);
            addTotalRow(totals, "Grand Total", pdfCurrency + payment.getAmountPaid(), h2Font);
            doc.add(totals);

            doc.add(Chunk.NEWLINE);
            Paragraph footer = new Paragraph("Thank you for dining with FoodSphere! " + tagline, mutedFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new BadRequestException("Unable to generate PDF invoice: " + ex.getMessage());
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Color bg) {
        PdfPCell c = new PdfPCell(new Phrase(text, new Font(Font.HELVETICA, 10, Font.BOLD, Color.WHITE)));
        c.setBackgroundColor(bg);
        c.setPadding(8);
        c.setBorder(Rectangle.NO_BORDER);
        table.addCell(c);
    }

    private PdfPCell cell(String text, Font font, int align) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setPadding(7);
        c.setHorizontalAlignment(align);
        c.setBorderColor(new Color(226, 232, 240));
        return c;
    }

    private void addTotalRow(PdfPTable table, String label, String value, Font font) {
        PdfPCell l = new PdfPCell(new Phrase(label, font));
        l.setBorder(Rectangle.BOTTOM);
        l.setBorderColor(new Color(226, 232, 240));
        l.setPadding(6);
        PdfPCell v = new PdfPCell(new Phrase(value, font));
        v.setHorizontalAlignment(Element.ALIGN_RIGHT);
        v.setBorder(Rectangle.BOTTOM);
        v.setBorderColor(new Color(226, 232, 240));
        v.setPadding(6);
        table.addCell(l);
        table.addCell(v);
    }

    private String normalizeIdempotencyKey(String headerKey, String bodyKey) {
        String candidate = (headerKey != null && !headerKey.isBlank()) ? headerKey : bodyKey;
        if (candidate == null || candidate.isBlank()) {
            return null;
        }
        String trimmed = candidate.trim();
        return trimmed.length() > 80 ? trimmed.substring(0, 80) : trimmed;
    }

    private String buildSafeReference(PaymentMethod method, String rawRef) {
        if (rawRef != null && !rawRef.isBlank()) {
            return rawRef.trim();
        }
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return switch (method) {
            case CASH -> "CASH-" + suffix;
            case UPI -> "UPI-" + suffix;
            case CARD -> "CARD-POS-" + suffix;
        };
    }

    private String generateInvoiceNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "INV-" + datePart + "-" + suffix;
    }

    public PaymentDto toDto(Payment p) {
        Order o = p.getOrder();
        return new PaymentDto(
                p.getId(),
                p.getInvoiceNumber(),
                o.getId(),
                o.getOrderNumber(),
                o.getCustomer() != null ? o.getCustomer().getFullName() : "Walk-in Guest",
                o.getTable() != null ? o.getTable().getTableNumber() : null,
                p.getPaymentMethod(),
                p.getPaymentStatus(),
                p.getSubtotal(),
                p.getDiscountAmount(),
                p.getTaxRate(),
                p.getTaxAmount(),
                p.getAmountPaid(),
                p.getTransactionReference(),
                p.getPaidAt(),
                p.getProcessedBy() != null ? p.getProcessedBy().getFullName() : "POS System"
        );
    }
}
