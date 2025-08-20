// Configuración de Google Sheets
const SHEET_ID = "1aysP32fkIcIQbqySHuT2N5m67UM2MIbuNmPF9QzIESA";
const SHEET_NAME = "hoja 1";
const API_KEY = "AIzaSyDp85PyAhUiHbstwJesGLNLkugQqVXiuhs"; // ⚠️ CAMBIAR POR TU API KEY REAL

// Elementos del DOM
const loadingElement = document.getElementById("loading");
const productsGrid = document.getElementById("products-grid");

// Función para obtener datos de Google Sheets
async function fetchProductsFromSheet() {
  try {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Error al conectar con Google Sheets");
    }

    const data = await response.json();
    return parseSheetData(data.values);
  } catch (error) {
    console.error("Error:", error);
    showError(
      "No se pudieron cargar los productos. Por favor, intenta más tarde."
    );
    return [];
  }
}

// Función para parsear los datos de la hoja
function parseSheetData(values) {
  if (!values || values.length < 2) {
    return [];
  }

  const headers = values[0];
  const products = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.length > 0 && row[0]) {
      // Solo si hay nombre de producto
      const product = {
        nombre: row[0] || "",
        color: row[1] || "",
        talles: row[2] ? row[2].split(",").map((t) => t.trim()) : [],
        precio: parseInt(row[3]) || 0,
        stock: (row[4] || "").toLowerCase() === "s",
        fotos: row[5] ? row[5].split(",").map((url) => url.trim()) : [],
        destacado: (row[6] || "").toLowerCase() === "s",
      };
      products.push(product);
    }
  }

  return products;
}

// Función para formatear precio
function formatPrice(price) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
  }).format(price);
}

// Función para crear el carrusel de imágenes
function createCarousel(photos, productName) {
  if (!photos || photos.length === 0) {
    return `
      <div class="product-carousel">
        <div class="carousel-slide" style="background: linear-gradient(45deg, #f0f2ff, #e8ecff); display: flex; align-items: center; justify-content: center;">
          <i class="fas fa-image" style="font-size: 3rem; color: #02278a; opacity: 0.3;"></i>
        </div>
      </div>
    `;
  }

  const slides = photos
    .map(
      (photo) => `
    <div class="carousel-slide" style="background-image: url('${photo}')"></div>
  `
    )
    .join("");

  const indicators =
    photos.length > 1
      ? `
    <div class="carousel-indicators">
      ${photos
        .map(
          (_, index) => `
        <div class="carousel-indicator ${
          index === 0 ? "active" : ""
        }" data-slide="${index}"></div>
      `
        )
        .join("")}
    </div>
  `
      : "";

  const navigation =
    photos.length > 1
      ? `
    <button class="carousel-nav carousel-prev" data-direction="prev">
      <i class="fas fa-chevron-left"></i>
    </button>
    <button class="carousel-nav carousel-next" data-direction="next">
      <i class="fas fa-chevron-right"></i>
    </button>
  `
      : "";

  return `
    <div class="product-carousel">
      <div class="carousel-container">
        ${slides}
      </div>
      ${navigation}
      ${indicators}
    </div>
  `;
}

// Función para crear una tarjeta de producto
function createProductCard(product) {
  const sizesHtml =
    product.talles.length > 0
      ? `
    <div class="product-sizes">
      <div class="sizes-label">Talles disponibles:</div>
      <div class="sizes-list">
        ${product.talles
          .map((size) => `<span class="size-badge">${size}</span>`)
          .join("")}
      </div>
    </div>
  `
      : "";

  const badgeHtml = product.destacado
    ? '<div class="product-badge">Destacado</div>'
    : "";

  return `
    <div class="product-card">
      ${badgeHtml}
      ${createCarousel(product.fotos, product.nombre)}
      <div class="product-info">
        <div class="product-header">
          <h3 class="product-name">${product.nombre}</h3>
          <span class="product-color">${product.color}</span>
        </div>
        ${sizesHtml}
        <div class="product-footer">
          <div class="product-price">${formatPrice(product.precio)}</div>
          <div class="stock-status ${
            product.stock ? "stock-available" : "stock-unavailable"
          }">
            <i class="fas ${
              product.stock ? "fa-check-circle" : "fa-times-circle"
            }"></i>
            ${product.stock ? "Disponible" : "Sin stock"}
          </div>
        </div>
      </div>
    </div>
  `;
}

// Función para inicializar carruseles
function initializeCarousels() {
  const carousels = document.querySelectorAll(".product-carousel");

  carousels.forEach((carousel) => {
    const container = carousel.querySelector(".carousel-container");
    const slides = carousel.querySelectorAll(".carousel-slide");
    const indicators = carousel.querySelectorAll(".carousel-indicator");
    const prevBtn = carousel.querySelector(".carousel-prev");
    const nextBtn = carousel.querySelector(".carousel-next");

    if (slides.length <= 1) return;

    let currentSlide = 0;

    function updateCarousel() {
      container.style.transform = `translateX(-${currentSlide * 100}%)`;
      indicators.forEach((indicator, index) => {
        indicator.classList.toggle("active", index === currentSlide);
      });
    }

    function nextSlide() {
      currentSlide = (currentSlide + 1) % slides.length;
      updateCarousel();
    }

    function prevSlide() {
      currentSlide = (currentSlide - 1 + slides.length) % slides.length;
      updateCarousel();
    }

    if (nextBtn) nextBtn.addEventListener("click", nextSlide);
    if (prevBtn) prevBtn.addEventListener("click", prevSlide);

    indicators.forEach((indicator, index) => {
      indicator.addEventListener("click", () => {
        currentSlide = index;
        updateCarousel();
      });
    });

    // Auto-slide cada 5 segundos
    setInterval(nextSlide, 5000);
  });
}

// Función para mostrar error
function showError(message) {
  loadingElement.style.display = "none";
  productsGrid.innerHTML = `
    <div class="error-message">
      <i class="fas fa-exclamation-triangle"></i>
      ${message}
    </div>
  `;
}

// Función para renderizar productos
function renderProducts(products) {
  loadingElement.style.display = "none";

  if (products.length === 0) {
    showError("No se encontraron productos disponibles.");
    return;
  }

  // Filtrar solo productos con stock y destacados para la página principal
  const featuredProducts = products.filter(
    (product) => product.stock && product.destacado
  );
  const displayProducts =
    featuredProducts.length > 0
      ? featuredProducts
      : products.filter((product) => product.stock);

  productsGrid.innerHTML = displayProducts.map(createProductCard).join("");

  // Animar las tarjetas
  setTimeout(() => {
    const cards = document.querySelectorAll(".product-card");
    cards.forEach((card, index) => {
      setTimeout(() => {
        card.classList.add("loaded");
      }, index * 100);
    });

    // Inicializar carruseles después de que las tarjetas estén visibles
    setTimeout(initializeCarousels, 500);
  }, 100);
}

// Smooth scroll para el indicador de scroll
document
  .querySelector(".scroll-indicator")
  .addEventListener("click", function () {
    document.querySelector(".products-section").scrollIntoView({
      behavior: "smooth",
    });
  });

// Función para mostrar mensaje del catálogo
function showCatalogMessage() {
  alert(
    "¡Próximamente! El catálogo completo estará disponible en una página dedicada con todas nuestras colecciones."
  );
}

// Inicializar la aplicación
async function init() {
  const products = await fetchProductsFromSheet();
  renderProducts(products);
}

document.addEventListener("DOMContentLoaded", init);
