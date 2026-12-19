import { useEffect, useState } from "react";
import AddProductForm from "./components/AddProductForm";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";
import "./App.css";

// Check whether a product is running low on stock
function isLowStock(product) {
  return product.quantity > 0 && product.quantity <= product.minStockLevel;
}

function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Control which authentication page is displayed
  const [authPage, setAuthPage] = useState("login");

  // Store the authentication token after login
  const [token, setToken] = useState(null);

  // Save the token when the user logs in
  function handleLogin(newToken) {
    setToken(newToken);
  }

  // Clear the authentication state when logging out
  function handleLogout() {
    setToken(null);
    setProducts([]);
    setSearch("");
    setCategory("");
    setLowStockOnly(false);
    setAuthPage("login");
  }

  // Fetch products from the protected Express API
  async function fetchProducts() {
    if (!token) return;

    try {
      const response = await fetch(
        "http://localhost:5000/api/products",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error(error.message);
    }
  }

  // Load inventory after successful authentication
  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    async function loadProducts() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();
        setProducts(data);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error(error.message);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, [token]);

  // Delete an existing product
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete product");
      }

      await fetchProducts();
    } catch (error) {
      console.error(error.message);
      alert("Unable to delete product.");
    }
  }

  // Edit an existing product
  async function handleEdit(product) {
    const price = window.prompt(
      "Enter new price:",
      product.price
    );

    if (price === null) return;

    const quantity = window.prompt(
      "Enter new quantity:",
      product.quantity
    );

    if (quantity === null) return;

    // Validate the entered price and quantity
    if (
      price.trim() === "" ||
      quantity.trim() === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) < 0
    ) {
      alert("Please enter a valid price and quantity.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${product._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            price: Number(price),
            quantity: Number(quantity),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update product");
      }

      await fetchProducts();
    } catch (error) {
      console.error(error.message);
      alert("Unable to update product.");
    }
  }

  // Calculate inventory statistics
  const totalProducts = products.length;

  const totalStockUnits = products.reduce(
    (total, product) => total + product.quantity,
    0
  );

  const lowStockItems = products.filter(isLowStock).length;

  const outOfStockItems = products.filter(
    (product) => product.quantity === 0
  ).length;

  // Generate the available product categories
  const categories = [
    ...new Set(products.map((product) => product.category)),
  ].sort();

  // Filter products by search, category, and stock status
  const query = search.trim().toLowerCase();

  const visibleProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(query) &&
      (!category || product.category === category) &&
      (!lowStockOnly || isLowStock(product))
  );

  // Display authentication forms before dashboard access
  if (!token) {
    if (authPage === "register") {
  return (
    <div className="auth-container">
      <RegisterForm
        onShowLogin={() => setAuthPage("login")}
      />
    </div>
  );
}

    return (
      <div className="auth-container">
        <LoginForm onLogin={handleLogin} />

        <p className="auth-switch">
          Don't have an account?{" "}
          <button
            type="button"
            onClick={() => setAuthPage("register")}
          >
            Register
          </button>
        </p>
      </div>
    );
  }

  // Display the Inventory Management Dashboard
  return (
    <div className="dashboard">

      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <p className="dashboard-subtitle">
            INVENTORY MANAGEMENT
          </p>

          <h1>Dashboard</h1>

          <p>
            Manage your products and monitor inventory levels.
          </p>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <main className="dashboard-content">

        {/* Inventory Statistics */}
        <section className="stats-grid">

          <div className="stat-card">
            <span className="stat-label">
              Total Products
            </span>

            <h2>{totalProducts}</h2>

            <p>Products in inventory</p>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              Total Stock Units
            </span>

            <h2>{totalStockUnits}</h2>

            <p>Available inventory units</p>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              Low Stock Items
            </span>

            <h2 className="warning-text">
              {lowStockItems}
            </h2>

            <p>Products needing attention</p>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              Out of Stock
            </span>

            <h2 className="danger-text">
              {outOfStockItems}
            </h2>

            <p>Unavailable products</p>
          </div>

        </section>

        {/* Low-Stock Alerts */}
        {lowStockItems > 0 && (
          <section
            className="alert-panel"
            role="alert"
          >
            <div className="alert-heading">
              <h3>⚠️ Low Stock Alert</h3>

              <span>{lowStockItems} item(s)</span>
            </div>

            <p>
              The following products are running low on stock:
            </p>

            <ul>
              {products.filter(isLowStock).map((product) => (
                <li key={product._id}>
                  <strong>{product.name}</strong>

                  <span>
                    {product.quantity} remaining
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Add Product Section */}
        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Add New Product</h2>

              <p>
                Add products to your inventory.
              </p>
            </div>
          </div>

          <div className="product-form-container">
            <AddProductForm
              onProductAdded={fetchProducts}
              token={token}
            />
          </div>
        </section>

        {/* Product Inventory Section */}
        <section className="dashboard-card">

          <div className="section-header">
            <div>
              <h2>Product Inventory</h2>

              <p>
                View and manage your existing products.
              </p>
            </div>

            <span className="product-count">
              {totalProducts} Products
            </span>
          </div>

          {/* Search and Filtering */}
          <div className="filter-bar">

            <div className="filter-group">
              <label htmlFor="product-search">
                Search Products
              </label>

              <input
                id="product-search"
                type="search"
                placeholder="Search by product name..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <div className="filter-group">
              <label htmlFor="category-filter">
                Category
              </label>

              <select
                id="category-filter"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
              >
                <option value="">
                  All Categories
                </option>

                {categories.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <label className="checkbox-filter">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(event) =>
                  setLowStockOnly(event.target.checked)
                }
              />

              Low Stock Only
            </label>

          </div>

          {/* Inventory Table */}
          <div className="table-container">

            <table className="inventory-table">

              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {visibleProducts.map((product) => (
                  <tr key={product._id}>

                    <td className="product-name">
                      {product.name}
                    </td>

                    <td>
                      {product.category}
                    </td>

                    <td>
                      ${Number(product.price).toFixed(2)}
                    </td>

                    <td>
                      {product.quantity}
                    </td>

                    <td>
                      {product.quantity === 0 ? (
                        <span className="status-badge out-of-stock">
                          Out of Stock
                        </span>
                      ) : isLowStock(product) ? (
                        <span className="status-badge low-stock">
                          Low Stock
                        </span>
                      ) : (
                        <span className="status-badge in-stock">
                          In Stock
                        </span>
                      )}
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() =>
                            handleEdit(product)
                          }
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() =>
                            handleDelete(product._id)
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

            {/* Empty Inventory Messages */}
            {products.length === 0 ? (
              <p className="empty-message">
                No products available.
              </p>
            ) : visibleProducts.length === 0 ? (
              <p className="empty-message">
                No products match your filters.
              </p>
            ) : null}

          </div>

        </section>

      </main>
    </div>
  );
}

export default App;