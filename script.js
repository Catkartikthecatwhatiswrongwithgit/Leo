const products = [
  { id: 1, name: 'Wireless Headphones', category: 'Electronics', price: 79 },
  { id: 2, name: 'Ceramic Coffee Mug', category: 'Home', price: 15 },
  { id: 3, name: 'Yoga Mat Pro', category: 'Fitness', price: 35 },
  { id: 4, name: 'Classic Hoodie', category: 'Fashion', price: 48 },
  { id: 5, name: 'Smart Desk Lamp', category: 'Home', price: 42 },
  { id: 6, name: 'Portable Speaker', category: 'Electronics', price: 64 }
];

const productGrid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const cartCount = document.getElementById('cartCount');

let cartItems = 0;

function renderProducts(list) {
  productGrid.innerHTML = '';

  if (list.length === 0) {
    productGrid.innerHTML = '<p class="muted">No matching products found.</p>';
    return;
  }

  list.forEach((product) => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.innerHTML = `
      <p class="muted">${product.category}</p>
      <h4>${product.name}</h4>
      <p class="price">$${product.price}</p>
      <button class="add-btn" data-id="${product.id}">Add to cart</button>
    `;
    productGrid.appendChild(card);
  });
}

productGrid.addEventListener('click', (event) => {
  const target = event.target;
  if (target instanceof HTMLElement && target.classList.contains('add-btn')) {
    cartItems += 1;
    cartCount.textContent = String(cartItems);
  }
});

searchInput.addEventListener('input', (event) => {
  const query = event.target.value.trim().toLowerCase();
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query)
  );
  renderProducts(filtered);
});

renderProducts(products);
