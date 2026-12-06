'use strict';

const API_URL = 'http://localhost:3000';
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

class BakeryOrder {
    constructor(
        customerName = 'Гость',
        phone = 'Не указан',
        dessert = 'Не выбран',
        quantity = 1,
        comment = '',
        isAgreed = false
    ) {
        this.customerName = String(customerName).trim() || 'Гость';
        this.phone = String(phone).trim() || 'Не указан';
        this.dessert = String(dessert).trim() || 'Не выбран';

        const parsedQuantity = Number(quantity);
        this.quantity = parsedQuantity > 0 ? parsedQuantity : 1;

        this.comment = String(comment || '').trim() || 'Без дополнительных пожеланий';
        this.isAgreed = Boolean(isAgreed);
        this.createdAt = new Date().toLocaleString('ru-RU');
    }

    printFormattedToConsole() {
        console.group('Новый заказ — Кондитерская «Pusheen cat» :3');
        console.log(`Клиент:            ${this.customerName}`);
        console.log(`Телефон:           ${this.phone}`);
        console.log(`Десерт:            ${this.dessert}`);
        console.log(`Количество порций: ${this.quantity} шт.`);
        console.log(`Пожелания:         ${this.comment}`);
        console.log(`Согласие на ПДн:   ${this.isAgreed ? 'Да' : 'Нет'}`);
        console.log(`Дата оформления:   ${this.createdAt}`);
        console.groupEnd();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initOrderForm();
    initPriceTable();
});

function initOrderForm() {
    const orderForm = document.getElementById('orderForm');
    if (!orderForm) {
        return;
    }

    const nameInput = document.getElementById('customerName');
    const phoneInput = document.getElementById('customerPhone');
    const dessertSelect = document.getElementById('dessertSelect');
    const quantityInput = document.getElementById('quantityInput');
    const commentInput = document.getElementById('commentInput');
    const agreementCheckbox = document.getElementById('agreementCheckbox');

    const nameHint = document.getElementById('nameHint');
    const phoneHint = document.getElementById('phoneHint');
    const quantityHint = document.getElementById('quantityHint');
    const agreementHint = document.getElementById('agreementHint');
    const orderStatus = document.getElementById('orderStatus');

    const setFieldValidity = (input, hintElement, isValid, message) => {
        hintElement.textContent = isValid ? '' : message;
        if (input.type !== 'checkbox') {
            input.classList.toggle('order-form__input_invalid', !isValid);
            input.classList.toggle('order-form__input_valid', isValid);
        }
        return isValid;
    };

    const validateName = () => {
        const value = nameInput.value.trim();
        if (!value) {
            return setFieldValidity(nameInput, nameHint, false, 'Пожалуйста, введите ваше имя.');
        }
        if (value.length < 2) {
            return setFieldValidity(nameInput, nameHint, false, 'Имя должно содержать минимум 2 символа.');
        }
        // Должно начинаться и заканчиваться буквой (никаких "---" или одиночных дефисов)
        if (!/^[а-яА-ЯёЁa-zA-Z]+(?:[\s-][а-яА-ЯёЁa-zA-Z]+)*$/.test(value)) {
            return setFieldValidity(
                nameInput,
                nameHint,
                false,
                'Имя должно состоять из букв (допустимы одиночный пробел или дефис внутри).'
            );
        }
        return setFieldValidity(nameInput, nameHint, true, '');
    };

    const validatePhone = () => {
        const value = phoneInput.value.trim();
        if (!value) {
            return setFieldValidity(phoneInput, phoneHint, false, 'Укажите номер телефона.');
        }

        const isStrictFormat = /^(\+7|8)(?:\s?\(\d{3}\)\s?|[\s-]?\d{3}[\s-]?)\d{3}[\s-]?\d{2}[\s-]?\d{2}$/.test(value);
        if (!isStrictFormat) {
            return setFieldValidity(
                phoneInput,
                phoneHint,
                false,
                'Введите корректный номер: +7 (967) 123-45-67 или 89671234567.'
            );
        }
        return setFieldValidity(phoneInput, phoneHint, true, '');
    };

    const validateQuantity = () => {
        const raw = quantityInput.value.trim();
        if ( !/^[1-9]\d*$/.test(raw)) {
            return setFieldValidity(quantityInput, quantityHint, false, 'Введите целое число от 1 до 20 без ведущих нулей.');
        }
        const num = Number(raw);
        if (num < 1 || num > 20) {
            return setFieldValidity(quantityInput, quantityHint, false, 'Количество порций должно быть от 1 до 20.');
        }
        return setFieldValidity(quantityInput, quantityHint, true, '');
    };

    const validateAgreement = () => {
        if (!agreementCheckbox.checked) {
            return setFieldValidity(agreementCheckbox, agreementHint, false, 'Необходимо дать согласие на обработку данных.');
        }
        return setFieldValidity(agreementCheckbox, agreementHint, true, '');
    };

    nameInput.addEventListener('input', validateName);
    phoneInput.addEventListener('input', validatePhone);
    quantityInput.addEventListener('input', validateQuantity);
    agreementCheckbox.addEventListener('change', validateAgreement);

    quantityInput.addEventListener('keydown', (event) => {
        if ([',', '.', '-', '+', 'e', 'E'].includes(event.key)) {
            event.preventDefault();
        }
    });

    orderForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const isNameOk = validateName();
        const isPhoneOk = validatePhone();
        const isQuantityOk = validateQuantity();
        const isAgreementOk = validateAgreement();

        if (!isNameOk || !isPhoneOk || !isQuantityOk || !isAgreementOk) {
            orderStatus.textContent = 'Исправьте ошибки в форме перед отправкой.';
            orderStatus.className = 'order-form__status order-form__status_error';
            return;
        }

        const newOrder = new BakeryOrder(
            nameInput.value,
            phoneInput.value,
            dessertSelect.value,
            quantityInput.value,
            commentInput.value,
            agreementCheckbox.checked
        );

        newOrder.printFormattedToConsole();

        try {
            orderStatus.textContent = 'Отправка заказа на сервер...';
            orderStatus.className = 'order-form__status';

            const response = await fetch(`${API_URL}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newOrder)
            });

            if (!response.ok) {
                throw new Error(`Ошибка сервера: ${response.status}`);
            }

            orderStatus.textContent = `Спасибо, ${newOrder.customerName}! Заказ на «${newOrder.dessert}» (${newOrder.quantity} шт.) отправлен на сервер.`;
            orderStatus.className = 'order-form__status order-form__status_success';
            orderForm.reset();

            [nameInput, phoneInput, quantityInput].forEach((input) => {
                input.classList.remove('order-form__input_valid', 'order-form__input_invalid');
            });
        } catch (error) {
            console.error('Ошибка при отправке заказа:', error);
            orderStatus.textContent = 'Не удалось отправить заказ. Проверьте, запущен ли mock-json-server.';
            orderStatus.className = 'order-form__status order-form__status_error';
        }
    });
}

function initPriceTable() {
    const tableBody = document.getElementById('menuTableBody');
    const menuStatus = document.getElementById('menuStatus');
    if (!tableBody) {
        return;
    }

    const loadMenu = async () => {
        try {
            menuStatus.textContent = 'Загрузка актуального прайс-листа...';
            menuStatus.className = 'price-section__status';

            const response = await fetch(`${API_URL}/menu`);

            if (!response.ok) {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }

            const items = await response.json();

            if (!Array.isArray(items) || items.length === 0) {
                tableBody.innerHTML = `
                    <tr class="menu-table__row">
                        <td class="menu-table__cell menu-table__cell_align_center" colspan="3">Прайс-лист временно пуст</td>
                    </tr>
                `;
                menuStatus.textContent = 'Список десертов пуст.';
                return;
            }

            tableBody.innerHTML = items
                .map(
                    (item) => `
                    <tr class="menu-table__row">
                        <td class="menu-table__cell menu-table__cell_align_left">${item.name}</td>
                        <td class="menu-table__cell menu-table__cell_align_center">${item.weight}</td>
                        <td class="menu-table__cell menu-table__cell_align_right menu-table__cell_price">${Number(item.price).toLocaleString('ru-RU')} руб.</td>
                    </tr>
                `
                )
                .join('');

            const updateTime = new Date().toLocaleTimeString('ru-RU');
            menuStatus.textContent = `Прайс-лист актуален (обновлено в ${updateTime})`;
        } catch (error) {
            console.error('Ошибка загрузки прайс-листа:', error);
            menuStatus.textContent = 'Не удалось загрузить прайс-лист с сервера. Повторная попытка через 5 минут.';
            menuStatus.className = 'price-section__status price-section__status_error';
        }
    };

    loadMenu();

    setInterval(loadMenu, REFRESH_INTERVAL_MS);
}