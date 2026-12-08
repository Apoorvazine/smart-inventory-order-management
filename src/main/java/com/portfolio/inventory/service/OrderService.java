package com.portfolio.inventory.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.portfolio.inventory.dto.OrderItemRequest;
import com.portfolio.inventory.dto.OrderItemResponse;
import com.portfolio.inventory.dto.OrderRequest;
import com.portfolio.inventory.dto.OrderResponse;

import com.portfolio.inventory.entity.CustomerOrder;
import com.portfolio.inventory.entity.OrderItem;
import com.portfolio.inventory.entity.OrderStatus;
import com.portfolio.inventory.entity.Product;
import com.portfolio.inventory.respository.OrderRepository;
import com.portfolio.inventory.respository.ProductRepository;


@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(
            OrderRepository orderRepository,
            ProductRepository productRepository) {

        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    // Place New Order
    @Transactional
    public OrderResponse placeOrder(OrderRequest request) {

        CustomerOrder order = new CustomerOrder();

        BigDecimal totalAmount = BigDecimal.ZERO;

        Set<Long> processedProductIds = new HashSet<>();

        for (OrderItemRequest itemRequest : request.getItems()) {

            Long productId = itemRequest.getProductId();

            Integer requestedQuantity = itemRequest.getQuantity();

            // Prevent duplicate products in one order
            if (!processedProductIds.add(productId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate product ID: " + productId
                );
            }

            // Lock and fetch product
            Product product = productRepository
                    .findByIdForUpdate(productId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found: " + productId
                    ));

            // Check available stock
            if (product.getQuantity() < requestedQuantity) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for: " + product.getName()
                );
            }

            // Calculate subtotal
            BigDecimal price = product.getPrice();

            BigDecimal subtotal = price.multiply(
                    BigDecimal.valueOf(requestedQuantity)
            );

            // Reduce stock
            product.setQuantity(
                    product.getQuantity() - requestedQuantity
            );

            // Create order item
            OrderItem orderItem = new OrderItem();

            orderItem.setProduct(product);
            orderItem.setQuantity(requestedQuantity);
            orderItem.setPrice(price);

            order.addItem(orderItem);

            // Calculate total
            totalAmount = totalAmount.add(subtotal);
        }

        // Set total amount
        order.setTotalAmount(totalAmount);

        // Save order and order items
        CustomerOrder savedOrder = orderRepository.save(order);

        return convertToResponse(savedOrder);
    }

    // Get Order By ID
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {

        CustomerOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found: " + id
                ));

        return convertToResponse(order);
    }

    // Get All Orders
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {

        return orderRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Cancel Order and Restore Stock
    @Transactional
    public OrderResponse cancelOrder(Long id) {

        CustomerOrder order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found: " + id
                ));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order is already cancelled"
            );
        }

        // Restore product stock
        for (OrderItem item : order.getItems()) {

            Product product = productRepository
                    .findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found"
                    ));

            product.setQuantity(
                    product.getQuantity() + item.getQuantity()
            );
        }

        order.setStatus(OrderStatus.CANCELLED);

        CustomerOrder cancelledOrder =
                orderRepository.save(order);

        return convertToResponse(cancelledOrder);
    }

    // Entity to DTO conversion
    private OrderResponse convertToResponse(CustomerOrder order) {

        List<OrderItemResponse> itemResponses =
                new ArrayList<>();

        for (OrderItem item : order.getItems()) {

            BigDecimal subtotal = item.getPrice().multiply(
                    BigDecimal.valueOf(item.getQuantity())
            );

            itemResponses.add(
                    new OrderItemResponse(
                            item.getProduct().getId(),
                            item.getProduct().getName(),
                            item.getQuantity(),
                            item.getPrice(),
                            subtotal
                    )
            );
        }

        return new OrderResponse(
                order.getId(),
                order.getOrderDate(),
                order.getTotalAmount(),
                order.getStatus(),
                itemResponses
        );
    }
}