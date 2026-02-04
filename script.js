const API_URL = 'https://api.escuelajs.co/api/v1/products';

// State Management
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let itemsPerPage = 5;
let sortConfig = { key: null, direction: 'asc' };
let currentModalInstance = null;

// DOM Elements
const tableBody = document.getElementById('productTableBody');
const searchInput = document.getElementById('searchInput');
const pageSizeSelect = document.getElementById('pageSizeSelect');
const paginationEl = document.getElementById('pagination');
const pageInfoEl = document.getElementById('pageInfo');
const detailModalEl = document.getElementById('detailModal');

// Form Elements
const productIdInput = document.getElementById('productId');
const titleInput = document.getElementById('productTitle');
const priceInput = document.getElementById('productPrice');
const descInput = document.getElementById('productDescription');
const categoryInput = document.getElementById('productCategory');
const imageInput = document.getElementById('imageInput');
const previewImage = document.getElementById('previewImage');
const btnEdit = document.getElementById('btnEdit');
const btnSaveUpdate = document.getElementById('btnSaveUpdate');
const btnSaveCreate = document.getElementById('btnSaveCreate');
const modalTitle = document.getElementById('detailModalTitle');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    
    // Event Listeners
    searchInput.addEventListener('input', handleSearch);
    pageSizeSelect.addEventListener('change', handlePageSizeChange);
    
    // Xử lý xem trước ảnh khi chọn từ máy tính
    imageInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                previewImage.src = e.target.result;
                previewImage.style.display = 'block';
            }
            reader.readAsDataURL(file);
        }
    });
});

// --- Fetch Data ---
async function fetchProducts() {
    try {
        const response = await fetch(API_URL);
        allProducts = await response.json();
        // Lọc bỏ dữ liệu lỗi nếu cần
        filteredProducts = [...allProducts];
        renderTable();
    } catch (error) {
        console.error('Error fetching data:', error);
        alert('Không thể tải dữ liệu từ API');
    }
}

// --- Render Table ---
function renderTable() {
    tableBody.innerHTML = '';
    
    // Pagination logic
    const totalItems = filteredProducts.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    
    // Ensure current page is valid
    if (currentPage > totalPages) currentPage = totalPages || 1;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
    const currentData = filteredProducts.slice(startIndex, endIndex);

    // Render Rows
    if (currentData.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Không tìm thấy dữ liệu</td></tr>';
    } else {
        currentData.forEach(product => {
            // Xử lý ảnh: lấy ảnh đầu tiên hoặc ảnh placeholder nếu lỗi
            let imgUrl = 'https://placehold.co/50x50?text=No+Img';
            if (product.images && product.images.length > 0) {
                // Làm sạch url (API này đôi khi trả về chuỗi JSON stringify bị lỗi)
                let rawUrl = product.images[0];
                try {
                    if (rawUrl.startsWith('["')) {
                        rawUrl = JSON.parse(rawUrl)[0];
                    }
                    if (rawUrl.startsWith('http')) imgUrl = rawUrl;
                } catch(e) {}
            }

            const tr = document.createElement('tr');
            tr.className = 'product-row';
            // Bootstrap Tooltip cho description
            tr.setAttribute('data-bs-toggle', 'tooltip');
            tr.setAttribute('data-bs-placement', 'top');
            tr.setAttribute('title', product.description || 'No description');
            
            tr.innerHTML = `
                <td onclick="viewDetail(${product.id})">${product.id}</td>
                <td onclick="viewDetail(${product.id})"><img src="${imgUrl}" class="product-img-thumb" onerror="this.src='https://placehold.co/50x50?text=Err'"></td>
                <td onclick="viewDetail(${product.id})">${product.title}</td>
                <td onclick="viewDetail(${product.id})">$${product.price}</td>
                <td onclick="viewDetail(${product.id})">${product.category ? product.category.name : 'N/A'}</td>
                <td>
                    <button class="btn btn-sm btn-info text-white" onclick="viewDetail(${product.id})"><i class="bi bi-eye"></i></button>
                </td>
            `;
            tableBody.appendChild(tr);
        });
        
        // Re-initialize Tooltips for new elements
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }

    renderPagination(totalPages);
}

// --- Pagination ---
function renderPagination(totalPages) {
    paginationEl.innerHTML = '';
    
    // Previous Button
    const prevLi = document.createElement('li');
    prevLi.className = `page-item ${currentPage === 1 ? 'disabled' : ''}`;
    prevLi.innerHTML = `<a class="page-link" href="#" onclick="changePage(${currentPage - 1})">Prev</a>`;
    paginationEl.appendChild(prevLi);

    // Page Numbers (Simple logic: show all or simplified range)
    // Để đơn giản, hiển thị tối đa 5 trang xung quanh trang hiện tại
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
        const li = document.createElement('li');
        li.className = `page-item ${i === currentPage ? 'active' : ''}`;
        li.innerHTML = `<a class="page-link" href="#" onclick="changePage(${i})">${i}</a>`;
        paginationEl.appendChild(li);
    }

    // Next Button
    const nextLi = document.createElement('li');
    nextLi.className = `page-item ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}`;
    nextLi.innerHTML = `<a class="page-link" href="#" onclick="changePage(${currentPage + 1})">Next</a>`;
    paginationEl.appendChild(nextLi);

    pageInfoEl.innerText = `Trang ${currentPage} / ${totalPages > 0 ? totalPages : 1}`;
}

function changePage(page) {
    if (page < 1) return;
    currentPage = page;
    renderTable();
}

function handlePageSizeChange() {
    itemsPerPage = parseInt(pageSizeSelect.value);
    currentPage = 1;
    renderTable();
}

// --- Search ---
function handleSearch() {
    const keyword = searchInput.value.toLowerCase();
    filteredProducts = allProducts.filter(p => 
        p.title.toLowerCase().includes(keyword)
    );
    currentPage = 1;
    renderTable();
}

// --- Sorting ---
function handleSort(key) {
    // Toggle direction
    if (sortConfig.key === key) {
        sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
        sortConfig.key = key;
        sortConfig.direction = 'asc';
    }

    filteredProducts.sort((a, b) => {
        let valA = a[key];
        let valB = b[key];

        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });

    renderTable();
}

// --- Export CSV ---
function exportToCSV() {
    if (filteredProducts.length === 0) {
        alert("Không có dữ liệu để xuất!");
        return;
    }

    // Define headers
    const headers = ["ID", "Title", "Price", "Description", "Category"];
    
    // Map data based on CURRENT VIEW (filteredProducts)
    const rows = filteredProducts.map(p => [
        p.id,
        `"${p.title.replace(/"/g, '""')}"`, // Handle commas/quotes in csv
        p.price,
        `"${(p.description || '').replace(/"/g, '""')}"`,
        p.category ? p.category.name : ""
    ]);

    let csvContent = "data:text/csv;charset=utf-8," 
        + headers.join(",") + "\n" 
        + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "products_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- Modal & API Functions ---

// Helper to reset modal form
function resetModalForm() {
    document.getElementById('productForm').reset();
    previewImage.style.display = 'none';
    previewImage.src = '';
    
    // Disable inputs initially (View mode)
    setFormEditable(false);
}

function setFormEditable(isEditable) {
    titleInput.disabled = !isEditable;
    priceInput.disabled = !isEditable;
    descInput.disabled = !isEditable;
    categoryInput.disabled = !isEditable;
    imageInput.disabled = !isEditable;
}

// 1. View Detail
function viewDetail(id) {
    const product = allProducts.find(p => p.id === id);
    if (!product) return;

    resetModalForm();
    
    // Fill data
    productIdInput.value = product.id;
    titleInput.value = product.title;
    priceInput.value = product.price;
    descInput.value = product.description;
    categoryInput.value = product.category ? product.category.id : 1;

    // Show image
    if (product.images && product.images.length > 0) {
        let img = product.images[0];
        try { if(img.startsWith('["')) img = JSON.parse(img)[0]; } catch(e){}
        previewImage.src = img;
        previewImage.style.display = 'block';
    }

    // UI State for View
    modalTitle.innerText = "Chi tiết sản phẩm";
    btnEdit.classList.remove('d-none');
    btnSaveUpdate.classList.add('d-none');
    btnSaveCreate.classList.add('d-none');

    const modal = new bootstrap.Modal(detailModalEl);
    modal.show();
    currentModalInstance = modal;
}

// 2. Enable Edit Mode
function enableEditMode() {
    setFormEditable(true);
    modalTitle.innerText = "Chỉnh sửa sản phẩm";
    btnEdit.classList.add('d-none');
    btnSaveUpdate.classList.remove('d-none');
}

// 3. Open Create Modal
function openCreateModal() {
    resetModalForm();
    setFormEditable(true);
    
    modalTitle.innerText = "Tạo sản phẩm mới";
    btnEdit.classList.add('d-none');
    btnSaveUpdate.classList.add('d-none');
    btnSaveCreate.classList.remove('d-none');

    // Default category value
    categoryInput.value = 1;

    const modal = new bootstrap.Modal(detailModalEl);
    modal.show();
    currentModalInstance = modal;
}

// API: Update (PUT)
async function submitUpdate() {
    const id = productIdInput.value;
    const updateData = {
        title: titleInput.value,
        price: parseInt(priceInput.value),
        description: descInput.value,
        // API giả này yêu cầu ảnh là mảng URL string. 
        // Vì ta upload file local, nên ta sẽ giữ nguyên ảnh cũ hoặc dùng ảnh placeholder nếu ko có ảnh cũ.
        // Đây là giới hạn của Fake API Client-side.
        images: ["https://placehold.co/640x480?text=Updated+Image"] 
    };

    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });

        if (res.ok) {
            alert("Cập nhật thành công!");
            currentModalInstance.hide();
            fetchProducts(); // Reload data
        } else {
            alert("Lỗi khi cập nhật!");
        }
    } catch (e) {
        console.error(e);
        alert("Lỗi kết nối!");
    }
}

// API: Create (POST)
async function submitCreate() {
    const newData = {
        title: titleInput.value,
        price: parseInt(priceInput.value),
        description: descInput.value,
        categoryId: parseInt(categoryInput.value) || 1,
        images: ["https://placehold.co/640x480?text=New+Product"] // Placeholder URL
    };

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newData)
        });

        if (res.ok) {
            alert("Tạo mới thành công!");
            currentModalInstance.hide();
            fetchProducts();
        } else {
            const err = await res.json();
            alert("Lỗi: " + JSON.stringify(err));
        }
    } catch (e) {
        console.error(e);
        alert("Lỗi kết nối!");
    }
}