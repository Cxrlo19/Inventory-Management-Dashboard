import { useEffect, useState } from "react";
import AddProductForm from "./components/AddProductForm";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegistrationForm";

// Determine whether a product is running low on stock
function isLowStock(product) {
  return product.quantity > 0 && product.quantity <= product.minStockLevel;
}

function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [authPage, setAuthPage] = useState("Login");

  // Store the JWT after a successful login
  const [token, setToken] = useState(null);

  // Save the token when the user logs in
  function handleLogin(newToken) {
    setToken(newToken);
  }

  // Clear the authentication state when the user logs out
  function handleLogout() {
    setToken(null);
    setProducts([]);
    setSearch("");
    setCategory("");
    setLowStockOnly(false);
  }

  // Fetch products from our protected Express API
  async function fetchProducts() {
    if (!token) return;

    try {
      const response = await fetch("http://localhost:5000/api/products", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error(error.message);
    }
  }

  // Load products after the user logs in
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
    const price = window.prompt("Enter new price:", product.price);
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

  // Get the available categories from existing products
  const categories = [
    ...new Set(products.map((product) => product.category)),
  ].sort();

  // Filter inventory by search, category, and low-stock status
  const query = search.trim().toLowerCase();

  const visibleProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(query) &&
      (!category || product.category === category) &&
      (!lowStockOnly || isLowStock(product))
  );

  // Show the login page when the user is not authenticated
  // Show authentication forms before allowing dashboard access
if (!token) {
  if (authPage === "register") {
    return (
      <RegisterForm
        onShowLogin={() => setAuthPage("login")}
      />
    );
  }

  return (
    <div>
      <LoginForm onLogin={handleLogin} />

      <p>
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

  return (
    <div>
      <h1>Inventory Management Dashboard</h1>

      <button onClick={handleLogout}>Logout</button>

      {/* Dashboard statistics */}
      <p>Total Products: {totalProducts}</p>
      <p>Total Stock Units: {totalStockUnits}</p>
      <p>Low Stock Items: {lowStockItems}</p>
      <p>Out-of-Stock Items: {outOfStockItems}</p>
      {/* Display warnings for products needing restocking */}
{lowStockItems > 0 && (
  <div role="alert">
    <h3>⚠️ Low Stock Alert</h3>
    <p>
      {lowStockItems} product(s) are running low on stock.
    </p>
    <ul>
      {products.filter(isLowStock).map((product) => (
        <li key={product._id}>
          {product.name}: {product.quantity} remaining
        </li>
      ))}
    </ul>
  </div>
)}

      {/* Add Product */}
      <AddProductForm
        onProductAdded={fetchProducts}
        token={token}
      />

      <h2>Products</h2>

      {/* Product search and filtering */}
      <fieldset>
        <legend>Filter inventory</legend>

        <label>
          Search by product name{" "}
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>{" "}

        <label>
          Category{" "}
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>

            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>{" "}

        <label>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(event) =>
              setLowStockOnly(event.target.checked)
            }
          />
          Low stock only
        </label>
      </fieldset>

      {/* Display inventory products */}
      {products.length === 0 ? (
        <p>No products available.</p>
      ) : visibleProducts.length === 0 ? (
        <p>No products match your filters.</p>
      ) : (
        <ul>
          {visibleProducts.map((product) => (
            <li key={product._id}>
              {product.name} — {product.quantity} in stock
              {product.quantity === 0
                ? " (Out of stock)"
                : isLowStock(product)
                  ? " (Low stock)"
                  : ""}

              <button
                onClick={() => handleDelete(product._id)}
              >
                Delete
              </button>

              <button onClick={() => handleEdit(product)}>
                Edit
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;