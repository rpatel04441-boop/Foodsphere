package com.foodsphere.service;

import com.foodsphere.dto.AnalyticsDtos.*;
import com.foodsphere.dto.InventoryDtos.IngredientDto;
import com.foodsphere.entity.Order;
import com.foodsphere.entity.OrderStatus;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.repository.OrderRepository;
import com.foodsphere.repository.PaymentRepository;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class ReportService {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final InventoryService inventoryService;

    public ReportService(
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            InventoryService inventoryService) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional(readOnly = true)
    public ReportSummaryDto generateReport(LocalDate startDate, LocalDate endDate) {
        LocalDate end = endDate != null ? endDate : LocalDate.now();
        LocalDate start = startDate != null ? startDate : end.minusDays(29);
        if (start.isAfter(end)) {
            throw new BadRequestException("Start date cannot be after end date");
        }

        LocalDateTime startDt = start.atStartOfDay();
        LocalDateTime endDt = end.plusDays(1).atStartOfDay();

        List<Order> completedOrders = orderRepository.findByStatusAndCreatedAtBetweenOrderByCreatedAtAsc(
                OrderStatus.COMPLETED, startDt, endDt);

        BigDecimal totalRevenue = completedOrders.stream()
                .map(Order::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long orderCount = completedOrders.size();
        BigDecimal avgOrderVal = orderCount == 0
                ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(orderCount), 2, RoundingMode.HALF_UP);

        Map<LocalDate, List<Order>> byDate = new TreeMap<>();
        LocalDate cursor = start;
        while (!cursor.isAfter(end)) {
            byDate.put(cursor, new ArrayList<>());
            cursor = cursor.plusDays(1);
        }
        for (Order o : completedOrders) {
            byDate.computeIfPresent(o.getCreatedAt().toLocalDate(), (d, list) -> {
                list.add(o);
                return list;
            });
        }
        List<DailySalesPointDto> dailySeries = byDate.entrySet().stream()
                .map(e -> new DailySalesPointDto(
                        e.getKey(),
                        e.getValue().size(),
                        e.getValue().stream().map(Order::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add)
                ))
                .toList();

        List<FoodSalesDto> foodSales = orderRepository.findFoodSalesReport(startDt, endDt).stream()
                .map(r -> new FoodSalesDto(
                        ((Number) r[0]).longValue(),
                        (String) r[1],
                        (String) r[2],
                        ((Number) r[3]).longValue(),
                        (BigDecimal) r[4]
                ))
                .toList();

        List<CategorySalesDto> categorySales = orderRepository.findCategorySalesReport(startDt, endDt).stream()
                .map(r -> new CategorySalesDto(
                        (String) r[0],
                        ((Number) r[1]).longValue(),
                        (BigDecimal) r[2]
                ))
                .toList();

        List<PaymentMethodSummaryDto> paymentBreakdown = paymentRepository.summarizeByPaymentMethod(startDt, endDt).stream()
                .map(r -> new PaymentMethodSummaryDto(
                        r[0].toString(),
                        ((Number) r[1]).longValue(),
                        (BigDecimal) r[2]
                ))
                .toList();

        List<IngredientDto> inventorySnapshot = inventoryService.getAllIngredients();

        return new ReportSummaryDto(
                start,
                end,
                totalRevenue,
                orderCount,
                avgOrderVal,
                dailySeries,
                foodSales,
                categorySales,
                paymentBreakdown,
                inventorySnapshot
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(String type, LocalDate startDate, LocalDate endDate) {
        ReportSummaryDto report = generateReport(startDate, endDate);
        StringWriter sw = new StringWriter();
        try (CSVPrinter printer = new CSVPrinter(sw, CSVFormat.DEFAULT)) {
            switch (type.toLowerCase()) {
                case "food" -> {
                    printer.printRecord("Food ID", "Item Name", "Category", "Quantity Sold", "Revenue");
                    for (FoodSalesDto f : report.foodSales()) {
                        printer.printRecord(f.foodItemId(), f.name(), f.category(), f.quantitySold(), f.revenue());
                    }
                }
                case "category" -> {
                    printer.printRecord("Category", "Items Sold", "Revenue");
                    for (CategorySalesDto c : report.categorySales()) {
                        printer.printRecord(c.category(), c.itemsSold(), c.revenue());
                    }
                }
                case "inventory" -> {
                    printer.printRecord("ID", "Ingredient", "Unit", "Current Stock", "Min Level", "Unit Cost", "Low Stock", "Supplier");
                    for (IngredientDto i : report.inventorySnapshot()) {
                        printer.printRecord(i.id(), i.name(), i.unit(), i.currentStock(),
                                i.minimumStockLevel(), i.unitCost(), i.lowStock(), i.supplierName());
                    }
                }
                case "payments" -> {
                    printer.printRecord("Payment Method", "Transaction Count", "Total Collected");
                    for (PaymentMethodSummaryDto p : report.paymentBreakdown()) {
                        printer.printRecord(p.method(), p.count(), p.totalAmount());
                    }
                }
                default -> {
                    printer.printRecord("Date", "Completed Orders", "Revenue");
                    for (DailySalesPointDto d : report.dailySeries()) {
                        printer.printRecord(d.date(), d.orders(), d.revenue());
                    }
                }
            }
            printer.flush();
            return sw.toString().getBytes(StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw new BadRequestException("Failed to generate CSV report: " + ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public byte[] exportPdf(LocalDate startDate, LocalDate endDate) {
        ReportSummaryDto report = generateReport(startDate, endDate);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Color navy = new Color(16, 29, 50);
            Color orange = new Color(245, 158, 11);
            Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD, navy);
            Font subFont = new Font(Font.HELVETICA, 10, Font.ITALIC, orange);
            Font sectionFont = new Font(Font.HELVETICA, 12, Font.BOLD, navy);
            Font bodyFont = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.DARK_GRAY);

            doc.add(new Paragraph("FoodSphere - Business & Operations Report", titleFont));
            doc.add(new Paragraph("Smarter Dining. Better Management. | Period: "
                    + report.startDate() + " to " + report.endDate(), subFont));
            doc.add(Chunk.NEWLINE);

            doc.add(new Paragraph("Executive Summary", sectionFont));
            doc.add(new Paragraph("Total Revenue: Rs. " + report.totalRevenue()
                    + " | Completed Orders: " + report.completedOrders()
                    + " | Avg Order Value: Rs. " + report.averageOrderValue(), bodyFont));
            doc.add(Chunk.NEWLINE);

            doc.add(new Paragraph("Top Selling Dishes", sectionFont));
            PdfPTable foodTable = new PdfPTable(4);
            foodTable.setWidthPercentage(100);
            addHeader(foodTable, navy, "Dish Name", "Category", "Qty Sold", "Revenue (Rs.)");
            for (FoodSalesDto f : report.foodSales()) {
                foodTable.addCell(new Phrase(f.name(), bodyFont));
                foodTable.addCell(new Phrase(f.category(), bodyFont));
                foodTable.addCell(new Phrase(String.valueOf(f.quantitySold()), bodyFont));
                foodTable.addCell(new Phrase(String.valueOf(f.revenue()), bodyFont));
            }
            doc.add(foodTable);
            doc.add(Chunk.NEWLINE);

            doc.add(new Paragraph("Payment Method Breakdown", sectionFont));
            PdfPTable payTable = new PdfPTable(3);
            payTable.setWidthPercentage(100);
            addHeader(payTable, navy, "Method", "Transactions", "Total Collected (Rs.)");
            for (PaymentMethodSummaryDto p : report.paymentBreakdown()) {
                payTable.addCell(new Phrase(p.method(), bodyFont));
                payTable.addCell(new Phrase(String.valueOf(p.count()), bodyFont));
                payTable.addCell(new Phrase(String.valueOf(p.totalAmount()), bodyFont));
            }
            doc.add(payTable);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new BadRequestException("Failed to generate PDF report: " + ex.getMessage());
        }
    }

    private void addHeader(PdfPTable table, Color bg, String... headers) {
        Font f = new Font(Font.HELVETICA, 9, Font.BOLD, Color.WHITE);
        for (String h : headers) {
            PdfPCell c = new PdfPCell(new Phrase(h, f));
            c.setBackgroundColor(bg);
            c.setPadding(6);
            c.setBorder(Rectangle.NO_BORDER);
            table.addCell(c);
        }
    }
}
