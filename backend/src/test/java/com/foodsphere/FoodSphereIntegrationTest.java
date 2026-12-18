package com.foodsphere;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodsphere.entity.*;
import com.foodsphere.repository.*;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FoodSphereIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private FoodCategoryRepository categoryRepository;
    @Autowired private IngredientRepository ingredientRepository;
    @Autowired private RestaurantTableRepository tableRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private PaymentRepository paymentRepository;

    private String adminToken;

    @BeforeEach
    void setupAdminToken() throws Exception {
        if (adminToken != null) return;
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "username", "testadmin",
                "password", "TestAdmin@2026!"
        ));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        adminToken = json.get("token").asText();
    }

    @Test
    void testAuthenticationAndAuthorization() throws Exception {
        // 1. Unauthenticated request must return 401; public settings must return 200
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/settings/public"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurant_name").exists());
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());

        // 2. Wrong password returns 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", "testadmin",
                                "password", "WrongPass123!"
                        ))))
                .andExpect(status().isUnauthorized());

        // 3. Admin registers a STAFF user
        String staffUsername = "staff_test_" + System.nanoTime();
        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", staffUsername,
                                "email", staffUsername + "@foodsphere.local",
                                "password", "Staff@2026!",
                                "fullName", "Staff Tester",
                                "role", "STAFF"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ROLE_STAFF"));

        // 4. Login as STAFF
        MvcResult staffLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", staffUsername,
                                "password", "Staff@2026!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String staffToken = objectMapper.readTree(staffLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(staffUsername))
                .andExpect(jsonPath("$.role").value("ROLE_STAFF"));

        // 5. STAFF must be denied access to /api/staff and /api/settings (403 Forbidden)
        mockMvc.perform(get("/api/staff").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/settings").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isForbidden());

        // 6. STAFF can access menu & dashboard; unmapped routes return 404 instead of 500
        mockMvc.perform(get("/api/menu").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/nonexistent-endpoint").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void testMenuCrudOrderBillingInventoryDeductionAndDuplicatePrevention() throws Exception {
        // Seed category, ingredient, table, customer
        FoodCategory cat = categoryRepository.findByNameIgnoreCase("Starters")
                .orElseGet(() -> {
                    FoodCategory c = new FoodCategory();
                    c.setName("Starters");
                    c.setDisplayOrder(1);
                    return categoryRepository.save(c);
                });

        Ingredient paneer = new Ingredient();
        paneer.setName("Paneer Test " + System.nanoTime());
        paneer.setUnit("kg");
        paneer.setCurrentStock(new BigDecimal("10.000"));
        paneer.setMinimumStockLevel(new BigDecimal("2.000"));
        paneer.setUnitCost(new BigDecimal("300.00"));
        paneer = ingredientRepository.save(paneer);

        RestaurantTable table = new RestaurantTable();
        table.setTableNumber("T-99-" + (System.nanoTime() % 1000));
        table.setSeatingCapacity(4);
        table.setStatus(TableStatus.AVAILABLE);
        table = tableRepository.save(table);

        Customer customer = new Customer();
        customer.setFullName("Test Diner");
        customer.setPhone("+91-99999-" + (System.nanoTime() % 99999));
        customer = customerRepository.save(customer);

        // 1. Menu CRUD: Create Food Item with Recipe (0.250 kg per unit)
        String foodPayload = objectMapper.writeValueAsString(Map.of(
                "categoryId", cat.getId(),
                "name", "Test Paneer Tikka " + System.nanoTime(),
                "description", "Charred paneer cubes",
                "price", 300.00,
                "preparationTimeMinutes", 15,
                "isAvailable", true,
                "isVeg", true,
                "recipes", List.of(Map.of("ingredientId", paneer.getId(), "quantityRequired", 0.250))
        ));

        MvcResult foodRes = mockMvc.perform(post("/api/menu")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(foodPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.price").value(300.0))
                .andReturn();
        long foodId = objectMapper.readTree(foodRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Order Creation: 2x Paneer Tikka = 600.00 subtotal, 10% discount = 60.00, taxable = 540.00, GST 5% = 27.00, grandTotal = 567.00
        String orderPayload = objectMapper.writeValueAsString(Map.of(
                "customerId", customer.getId(),
                "tableId", table.getId(),
                "orderType", "DINE_IN",
                "discountPercent", 10.0,
                "items", List.of(Map.of("foodItemId", foodId, "quantity", 2))
        ));

        MvcResult orderRes = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(600.0))
                .andExpect(jsonPath("$.discountAmount").value(60.0))
                .andExpect(jsonPath("$.taxAmount").value(27.0))
                .andExpect(jsonPath("$.grandTotal").value(567.0))
                .andReturn();
        long orderId = objectMapper.readTree(orderRes.getResponse().getContentAsString()).get("id").asLong();

        // 3. Payment Processing with Idempotency-Key (also completes order and triggers inventory deduction)
        String idemKey1 = "idem-test-order-" + orderId;
        long paymentsBefore = paymentRepository.count();
        MvcResult payRes = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("Idempotency-Key", idemKey1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "paymentMethod", "UPI",
                                "transactionReference", "UPI-TEST-123"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountPaid").value(567.0))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        JsonNode payJson1 = objectMapper.readTree(payRes.getResponse().getContentAsString());
        long paymentId = payJson1.get("id").asLong();
        String invoiceNo1 = payJson1.get("invoiceNumber").asText();
        Assertions.assertEquals(paymentsBefore + 1, paymentRepository.count());

        // 3b. Retrying with the SAME Idempotency-Key must replay existing payment (200 OK) without creating duplicate payment/invoice
        MvcResult retryRes = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("Idempotency-Key", idemKey1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "paymentMethod", "UPI",
                                "transactionReference", "UPI-TEST-123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(paymentId))
                .andExpect(jsonPath("$.invoiceNumber").value(invoiceNo1))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        Assertions.assertEquals(paymentsBefore + 1, paymentRepository.count());

        // 4. Verify Invoice PDF Generation works
        mockMvc.perform(get("/api/payments/" + paymentId + "/invoice/pdf")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // 5. Prevent Duplicate Billing: paying same order again without matching idempotency key must return 409 Conflict
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("Idempotency-Key", "different-key-" + System.nanoTime())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "paymentMethod", "CASH"
                        ))))
                .andExpect(status().isConflict());
        Assertions.assertEquals(paymentsBefore + 1, paymentRepository.count());

        // 5b. Settle a second distinct order and confirm unique payment/invoice without interference
        MvcResult orderRes2 = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerId", customer.getId(),
                                "orderType", "TAKEAWAY",
                                "discountPercent", 0.0,
                                "items", List.of(Map.of("foodItemId", foodId, "quantity", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long orderId2 = objectMapper.readTree(orderRes2.getResponse().getContentAsString()).get("id").asLong();

        MvcResult payRes2 = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("Idempotency-Key", "idem-test-order-" + orderId2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId2,
                                "paymentMethod", "CASH"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        JsonNode payJson2 = objectMapper.readTree(payRes2.getResponse().getContentAsString());
        Assertions.assertNotEquals(paymentId, payJson2.get("id").asLong());
        Assertions.assertNotEquals(invoiceNo1, payJson2.get("invoiceNumber").asText());
        Assertions.assertEquals(paymentsBefore + 2, paymentRepository.count());

        // 6. Verify Inventory Deduction: 10.000 - (3 * 0.250) = 9.250 kg across both orders
        Ingredient afterDeduct = ingredientRepository.findById(paneer.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("9.250").compareTo(afterDeduct.getCurrentStock()));

        // 7. Prevent Double Inventory Deduction: completing already-completed order must NOT deduct again
        mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isOk());
        Ingredient afterSecondCall = ingredientRepository.findById(paneer.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("9.250").compareTo(afterSecondCall.getCurrentStock()));

        // 8. Verify Table was released back to AVAILABLE
        RestaurantTable releasedTable = tableRepository.findById(table.getId()).orElseThrow();
        Assertions.assertEquals(TableStatus.AVAILABLE, releasedTable.getStatus());
    }
}
