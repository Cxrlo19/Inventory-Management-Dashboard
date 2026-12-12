
import { useEffect, useState } from "react";
import AddProductForm from "./components/addProductForm";

function App() {
  const [products, setProducts] = useState([]);

  // Fetch products from MongoDB through our Express API
  async function fetchProducts() {
    try {
      const response = await fetch("http://localhost:5000/api/products");

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error(error.message);
    }
  }

  // Load products when the application first opens
  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        const response = await fetch("http://localhost:5000/api/products");

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        if (!cancelled) {
          setProducts(data);
        }
      } catch (error) {
        console.error(error.message);
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this product?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(
      `http://localhost:5000/api/products/${id}`,
      { method: "DELETE" }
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

  return (
    <div>
      <h1>Inventory Management Dashboard</h1>

      <AddProductForm onProductAdded={fetchProducts} />

      <h2>Products</h2>

      {products.length === 0 ? (
        <p>No products available.</p>
      ) : (
        <ul>
          {products.map((product) => (
  <li key={product._id}>
    {product.name} — {product.quantity} in stock

    <button
      onClick={() => handleDelete(product._id)}
    >
      Delete
    </button>
  </li>
))}
        </ul>
      )}
    </div>
  );
}

export default App;
