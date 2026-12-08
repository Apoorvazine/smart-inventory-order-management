# Smart Inventory & Order Management System

A full-stack Inventory and Order Management System developed using Java, Spring Boot, MySQL, and HTML, CSS, Bootstrap, and JavaScript.

## Project Overview

This application helps manage products, monitor stock availability, and handle customer orders. It maintains inventory consistency by automatically updating product quantities when orders are placed or cancelled.

## Technologies Used

- Java
- Spring Boot
- Spring Data JPA
- Hibernate
- MySQL
- REST APIs
- Swagger / OpenAPI
- HTML, CSS, Bootstrap
- JavaScript
- Maven

## Key Features

### Product Management
- Add, view, update, and delete products.
- Search products by keyword and category.
- Pagination and sorting.
- Product quantity management.

### Order Management
- Place customer orders.
- View all orders and order details.
- Cancel orders.
- Automatically update stock after order placement.
- Restore stock when an order is cancelled.

### Inventory Management
- Low-stock alerts with a configurable threshold.
- Stock availability validation.
- Prevent duplicate products in a single order.
- Transaction management and rollback for data consistency.
- Pessimistic locking to help prevent concurrent stock updates.

### API Documentation
- Integrated Swagger UI for API documentation and testing.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Get all products |
| POST | `/api/products` | Add a product |
| GET | `/api/orders` | Get all orders |
| POST | `/api/orders` | Place an order |
| GET | `/api/orders/{id}` | Get order by ID |
| POST | `/api/orders/{id}/cancel` | Cancel an order |
| GET | `/api/products/low-stock?threshold=30` | Get low-stock products |

## How to Run the Project

1. Clone the repository.
2. Open the project in Spring Tool Suite or another Java IDE.
3. Create a MySQL database.
4. Configure your database connection in `application.properties`.
5. Set the `DB_PASSWORD` environment variable with your MySQL password.
6. Run the Spring Boot application.

The application runs at:

`http://localhost:8080/`

Swagger UI:

`http://localhost:8080/swagger-ui/index.html`

## Project Structure

- `controller` – REST API controllers
- `service` – Business logic
- `repository` – Database operations
- `entity` – JPA entities
- `dto` – Request and response objects
- `exception` – Global exception handling
- `resources/static` – Frontend files

## Author

Apoorva Zine


## Project Screenshots

### Dashboard
![Dashboard](screenshots/Dashboard.png)

### Product Management
![Products](screenshots/Products.png)

### Order Management
![Orders](screenshots/Orders.png)

### Stock Alerts
![Stock Alerts](screenshots/Stock%20Alerts.png)
