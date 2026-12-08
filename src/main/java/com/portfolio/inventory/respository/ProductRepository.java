package com.portfolio.inventory.respository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.portfolio.inventory.entity.Product;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;





@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {


    @Query("""
        SELECT p FROM Product p
        WHERE (:keyword IS NULL OR
               LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(p.category) LIKE LOWER(CONCAT('%', :keyword, '%')))
        AND (:category IS NULL OR
             LOWER(p.category) = LOWER(:category))
        """)
    Page<Product> searchProducts(
            @Param("keyword") String keyword,
            @Param("category") String category,
            Pageable pageable
    );
    
    List<Product> findByQuantityLessThanEqual(Integer quantity);
    
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
    
    
}
