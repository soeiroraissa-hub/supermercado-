/* ==========================================
   DA-GENTE • LÓGICA DE INTERFACE & CORREÇÕES
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {
    // 1. MENU MOBILE
    const mobileToggle = document.querySelector('.mobile-toggle');
    const nav = document.querySelector('.nav');

    if (mobileToggle && nav) {
        mobileToggle.addEventListener('click', () => {
            nav.classList.toggle('active');
        });

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('active');
            });
        });
    }

    // 2. MODAL DO CARRINHO (Classes, ESC, Fora, X)
    const openCartBtn = document.getElementById('open-cart-btn');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartModal = document.getElementById('cart-modal');

    if (openCartBtn && cartModal) {
        openCartBtn.addEventListener('click', () => {
            cartModal.classList.add('active');
        });
    }

    if (closeCartBtn && cartModal) {
        closeCartBtn.addEventListener('click', () => {
            cartModal.classList.remove('active');
        });
    }

    if (cartModal) {
        cartModal.addEventListener('click', (e) => {
            if (e.target === cartModal) {
                cartModal.classList.remove('active');
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && cartModal) {
            cartModal.classList.remove('active');
        }
    });

    // 3. GERENCIAMENTO DO CARRINHO & LOCALSTORAGE
    let cart = JSON.parse(localStorage.getItem('dagente_cart')) || [];

    function updateCartUI() {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartCount = document.getElementById('cart-count');
        const cartTotal = document.getElementById('cart-total');

        if (!cartItemsContainer) return;

        const totalItemsCount = cart.reduce((acc, item) => acc + item.qty, 0);
        if (cartCount) cartCount.textContent = totalItemsCount;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="cart-empty">Seu carrinho está vazio.</p>';
            if (cartTotal) cartTotal.textContent = 'R$ 0,00';
            localStorage.setItem('dagente_cart', JSON.stringify(cart));
            return;
        }

        let html = '';
        let total = 0;

        cart.forEach((item, index) => {
            const itemTotal = item.price * item.qty;
            total += itemTotal;
            html += `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <span class="cart-item-title">${item.title}</span>
                        <span class="cart-item-price">R$ ${item.price.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <div class="cart-item-actions">
                        <button class="btn-qty" type="button" onclick="window.changeCartQty(${index}, -1)">-</button>
                        <span class="cart-item-qty">${item.qty}</span>
                        <button class="btn-qty" type="button" onclick="window.changeCartQty(${index}, 1)">+</button>
                        <button class="btn-remove" type="button" onclick="window.removeCartItem(${index})" title="Remover item">✕</button>
                    </div>
                </div>
            `;
        });

        cartItemsContainer.innerHTML = html;
        if (cartTotal) cartTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
        localStorage.setItem('dagente_cart', JSON.stringify(cart));
    }

    window.changeCartQty = function(index, delta) {
        if (!cart[index]) return;
        cart[index].qty += delta;
        if (cart[index].qty <= 0) {
            cart.splice(index, 1);
        }
        updateCartUI();
    };

    window.removeCartItem = function(index) {
        cart.splice(index, 1);
        updateCartUI();
    };

    // Adicionar produtos ao carrinho a partir dos botões da página
    document.querySelectorAll('.product-card').forEach(card => {
        const titleEl = card.querySelector('.product-card__title');
        const priceEl = card.querySelector('.product-card__price-promo');
        const btn = card.querySelector('.btn-buy-whatsapp');

        if (btn && titleEl && priceEl) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const title = titleEl.textContent.trim();
                const priceText = priceEl.textContent.replace('R$', '').trim().replace(/\./g, '').replace(',', '.');
                const price = parseFloat(priceText) || 0;

                const existingItem = cart.find(item => item.title === title);
                if (existingItem) {
                    existingItem.qty += 1;
                } else {
                    cart.push({ title, price, qty: 1 });
                }

                updateCartUI();
                if (cartModal) cartModal.classList.add('active');
            });
        }
    });

    // 4. CHECKOUT VIA WHATSAPP & HISTÓRICO DE PEDIDOS
    const checkoutBtn = document.getElementById('checkout-whatsapp-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (cart.length === 0) return;

            let message = "Olá! Gostaria de finalizar o seguinte pedido no DaGente:\n\n";
            let total = 0;

            cart.forEach(item => {
                const subtotal = item.price * item.qty;
                total += subtotal;
                message += `• ${item.qty}x ${item.title} — R$ ${subtotal.toFixed(2).replace('.', ',')}\n`;
            });

            message += `\n*Total do Pedido: R$ ${total.toFixed(2).replace('.', ',')}*`;

            let user = JSON.parse(localStorage.getItem('dagente_user'));
            if (user) {
                if (!user.orders) user.orders = [];
                user.orders.unshift({
                    date: new Date().toLocaleDateString('pt-BR') + ' às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    itemsCount: cart.reduce((acc, item) => acc + item.qty, 0),
                    total: total
                });
                localStorage.setItem('dagente_user', JSON.stringify(user));
                
                message += `\n\n*Dados do Cliente:*\nNome: ${user.name}\nE-mail: ${user.email}\nWhatsApp: ${user.phone}`;
                checkUserStatus();
            }

            const phone = "5511993715509";
            const whatsappUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
            
            cart = [];
            updateCartUI();
            if (cartModal) cartModal.classList.remove('active');

            window.open(whatsappUrl, '_blank');
        });
    }

    // Botões avulsos de atendimento via WhatsApp
    document.querySelectorAll('.cta-banner__actions .btn-buy-whatsapp, .header__actions .btn-buy-whatsapp').forEach(btn => {
        if (btn.id !== 'checkout-whatsapp-btn') {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const message = "Olá! Gostaria de tirar dúvidas e fazer minhas compras com um atendente do DaGente.";
                const phone = "5511993715509";
                window.open(`https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`, '_blank');
            });
        }
    });

    // 5. SISTEMA DE USUÁRIO ("MINHA CONTA") & CHECKUSERSTATUS
    const registerForm = document.getElementById('user-register-form');
    const registerMessage = document.getElementById('register-message');

    function checkUserStatus() {
        const guestView = document.getElementById('user-guest-view');
        const dashboardView = document.getElementById('user-dashboard-view');
        const headerState = document.getElementById('user-header-state');

        let user = JSON.parse(localStorage.getItem('dagente_user'));

        if (user) {
            if (guestView) guestView.style.display = 'none';
            if (dashboardView) dashboardView.style.display = 'block';

            const dashName = document.getElementById('dash-user-name');
            const dashEmail = document.getElementById('dash-user-email');
            const dashOrdersCount = document.getElementById('dash-orders-count');
            const historyList = document.getElementById('orders-history-list');

            if (dashName) dashName.textContent = user.name;
            if (dashEmail) dashEmail.textContent = `${user.email} • ${user.phone}`;
            
            const orders = user.orders || [];
            if (dashOrdersCount) dashOrdersCount.textContent = orders.length;

            if (historyList) {
                if (orders.length > 0) {
                    let ordersHtml = '';
                    orders.forEach(order => {
                        ordersHtml += `
                            <div class="order-item">
                                <div>
                                    <span class="order-item-date">${order.date}</span>
                                    <span class="order-item-count">${order.itemsCount} ${order.itemsCount === 1 ? 'item' : 'itens'}</span>
                                </div>
                                <span class="order-item-total">R$ ${order.total.toFixed(2).replace('.', ',')}</span>
                            </div>
                        `;
                    });
                    historyList.innerHTML = ordersHtml;
                } else {
                    historyList.innerHTML = '<p class="orders-empty">Nenhum pedido realizado ainda.</p>';
                }
            }

            if (headerState) {
                headerState.innerHTML = `<a href="#dashboard" class="header-user-link">Olá, ${user.name.split(' ')[0]}</a>`;
            }

        } else {
            if (guestView) guestView.style.display = 'block';
            if (dashboardView) dashboardView.style.display = 'none';

            if (headerState) {
                headerState.innerHTML = `<a href="#dashboard" class="header-user-link">Entrar / Cadastrar</a>`;
            }
        }

        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.onclick = () => {
                localStorage.removeItem('dagente_user');
                checkUserStatus();
            };
        }
    }

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value.trim();
            const email = document.getElementById('reg-email').value.trim();
            const phone = document.getElementById('reg-phone').value.trim();

            if (name && email && phone) {
                const userData = {
                    name,
                    email,
                    phone,
                    orders: []
                };

                localStorage.setItem('dagente_user', JSON.stringify(userData));

                if (registerMessage) {
                    registerMessage.innerHTML = '<span class="msg-success">Cadastro realizado com sucesso! Bem-vindo ao clube.</span>';
                }

                setTimeout(() => {
                    if (registerMessage) registerMessage.innerHTML = '';
                    registerForm.reset();
                    checkUserStatus();
                }, 1000);
            }
        });
    }

    // 6. INICIALIZAÇÃO
    updateCartUI();
    checkUserStatus();
});