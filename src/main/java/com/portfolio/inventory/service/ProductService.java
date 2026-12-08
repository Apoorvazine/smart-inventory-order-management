package com.portfolio.inventory.service;

import java.util.List;
import java.util.Set;

import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.portfolio.inventory.dto.ProductRequest;
import com.portfolio.inventory.dto.ProductResponse;
import com.portfolio.inventory.entity.Product;
import com.portfolio.inventory.respository.ProductRepository;

@Service
@Transactional
public class ProductService {

    private final ProductRepository productRepository;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("id", "name", "price", "quantity",
                   "category", "createdAt");

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // Convert Entity to Response DTO
    private ProductResponse convertToResponse(Product product) {

        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getCategory(),
                product.getPrice(),
                product.getQuantity(),
                product.getCreatedAt()
        );
    }

    // Convert Request DTO to Entity
    private Product convertToEntity(ProductRequest request) {

        Product product = new Product();

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setCategory(request.getCategory());
        product.setPrice(request.getPrice());
        product.setQuantity(request.getQuantity());

        return product;
    }

    // Add Product
    public ProductResponse addProduct(ProductRequest request) {

        Product product = convertToEntity(request);

        Product savedProduct = productRepository.save(product);

        return convertToResponse(savedProduct);
    }

    // Get All Products
    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts() {

        return productRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get Product By ID
    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found with ID: " + id
                ));

        return convertToResponse(product);
    }

    // Update Product
    public ProductResponse updateProduct(
            Long id, ProductRequest request) {

        Product existingProduct = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found with ID: " + id
                ));

        existingProduct.setName(request.getName());
        existingProduct.setDescription(request.getDescription());
        existingProduct.setCategory(request.getCategory());
        existingProduct.setPrice(request.getPrice());
        existingProduct.setQuantity(request.getQuantity());

        Product updatedProduct =
                productRepository.save(existingProduct);

        return convertToResponse(updatedProduct);
    }

    // Delete Product
    public void deleteProduct(Long id) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found with ID: " + id
                ));

        productRepository.delete(product);
    }

    // Search + Pagination + Sorting
    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(
            String keyword,
            String category,
            int page,
            int size,
            String sortBy,
            String direction) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Page must be >= 0 and size must be between 1 and 100"
            );
        }

        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {
            throw new IllegalArgumentException(
                    "Invalid sorting field: " + sortBy
            );
        }

        Sort.Direction sortDirection =
                Sort.Direction.fromString(direction);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(sortDirection, sortBy)
        );

        String searchKeyword =
                (keyword == null || keyword.isBlank())
                ? null : keyword.trim();

        String searchCategory =
                (category == null || category.isBlank())
                ? null : category.trim();

        return productRepository.searchProducts(
                    searchKeyword,
                    searchCategory,
                    pageable
                )
                .map(this::convertToResponse);
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getLowStockProducts(Integer threshold) {

        if (threshold == null || threshold < 0) {
            throw new IllegalArgumentException(
                    "Threshold cannot be negative"
            );
        }

        return productRepository
                .findByQuantityLessThanEqual(threshold)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }
    
}