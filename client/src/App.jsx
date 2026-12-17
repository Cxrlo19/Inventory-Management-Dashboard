
import { useEffect, useState } from "react";
import AddProductForm from "./components/AddProductForm";

function isLowStock(product) {
  return product.quantity > 0 && product.quantity <= product.minStockLevel;
}

function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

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

async function handleEdit(product) {
  const price = window.prompt("Enter new price:", product.price);
  if (price === null) return;

  const quantity = window.prompt(
    "Enter new quantity:",
    product.quantity
  );
  if (quantity === null) return;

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
const totalProducts = products.length;
const totalStockUnits = products.reduce((total, product) => total + product.quantity, 0);
const lowStockItems = products.filter(isLowStock).length;
const outOfStockItems = products.filter( (product) => product.quantity === 0).length;
const categories = [...new Set(products.map((product) => product.category))].sort();
const query = search.trim().toLowerCase();
const visibleProducts = products.filter((product) =>
  product.name.toLowerCase().includes(query) &&
  (!category || product.category === category) &&
  (!lowStockOnly || isLowStock(product))
);

  return (
    <div>
      <h1>Inventory Management Dashboard</h1>
      <p>Total Products: {totalProducts}</p>
      <p>Total Stock Units: {totalStockUnits}</p>
      <p>Low Stock Items: {lowStockItems}</p>
      <p>Out-of-Stock Items: {outOfStockItems} </p>

      <AddProductForm onProductAdded={fetchProducts} />

      <h2>Products</h2>
      <fieldset>
        <legend>Filter inventory</legend>
        <label>
          Search by product name{" "}
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>{" "}
        <label>
          Category{" "}
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>{" "}
        <label>
          <input type="checkbox" checked={lowStockOnly} onChange={(event) => setLowStockOnly(event.target.checked)} />
          Low stock only
        </label>
      </fieldset>

      {products.length === 0 ? (
        <p>No products available.</p>
      ) : visibleProducts.length === 0 ? (
        <p>No products match your filters.</p>
      ) : (
        <ul>
          {visibleProducts.map((product) => (
  <li key={product._id}>
    {product.name} — {product.quantity} in stock
    {product.quantity === 0 ? " (Out of stock)" : isLowStock(product) ? " (Low stock)" : ""}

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
