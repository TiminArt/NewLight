// feedback.js - Обработка формы обратной связи
(function() {
    if (window.feedbackFormHandlerLoaded) return;
    window.feedbackFormHandlerLoaded = true;

    document.addEventListener('DOMContentLoaded', function() {
        const form = document.getElementById('feedbackForm');
        if (!form) return;

        let isSubmitting = false;

        const alertBox = document.getElementById('feedbackAlert');
        const phoneInput = document.getElementById('phone');
        const messageInput = document.getElementById('message');
        const submitBtn = form.querySelector('.submit-btn');

        /* =======================
           МАСКА ТЕЛЕФОНА
        ======================= */
        if (phoneInput) {
            phoneInput.addEventListener('input', function(e) {

                let digits = phoneInput.value.replace(/\D/g, '');

                // Если начали с 8 — заменяем на 7
                if (digits.startsWith('8')) {
                    digits = '7' + digits.slice(1);
                }

                // Ограничиваем 11 цифрами
                digits = digits.substring(0, 11);

                let formatted = '';

                if (digits.length > 0) {
                    formatted = '+' + digits[0];

                    if (digits.length >= 2) {
                        formatted += ' (' + digits.slice(1, 4);
                    }
                    if (digits.length >= 5) {
                        formatted += ') ' + digits.slice(4, 7);
                    }
                    if (digits.length >= 8) {
                        formatted += '-' + digits.slice(7, 9);
                    }
                    if (digits.length >= 10) {
                        formatted += '-' + digits.slice(9, 11);
                    }
                }

                phoneInput.value = formatted;
            });

            // Перед отправкой очищаем номер (чтобы в Django ушли только цифры)
            form.addEventListener('submit', function() {
                phoneInput.value = phoneInput.value.replace(/\D/g, '');
            });
        }

        /* =======================
           ВАЛИДАЦИЯ СООБЩЕНИЯ
        ======================= */
        if (messageInput) {
            messageInput.addEventListener('input', function() {
                this.value = this.value.trimStart();

                const minLength = 10;
                const currentLength = this.value.length;

                if (currentLength < minLength && currentLength > 0) {
                    this.setCustomValidity(`Минимум ${minLength} символов (осталось ${minLength - currentLength})`);
                } else {
                    this.setCustomValidity('');
                }

                const counter = document.getElementById('messageCounter');
                if (counter) {
                    counter.textContent = `${currentLength}/${minLength}`;
                    counter.style.color = currentLength >= minLength ? 'green' : 'red';
                }
            });
        }

        /* =======================
           ОТПРАВКА ФОРМЫ
        ======================= */
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            if (isSubmitting) return;

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            isSubmitting = true;

            const btnText = submitBtn?.querySelector('.btn-text');
            const loader = submitBtn?.querySelector('.loader');

            try {
                if (submitBtn) submitBtn.disabled = true;
                if (btnText) btnText.style.opacity = '0.5';
                if (loader) loader.style.display = 'block';

                const formData = new FormData(form);
                const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]')?.value;

                if (!csrfToken) throw new Error('CSRF token not found');

                const response = await fetch(form.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-CSRFToken': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                if (!response.ok) {
                    const text = await response.text();
                    throw new Error(text || `HTTP error! status: ${response.status}`);
                }

                const data = await response.json();

                showAlert(
                    data.message || 
                    (data.status === 'success' ? 'Успешно отправлено!' : 'Ошибка'),
                    data.status === 'success' ? 'success' : 'error'
                );

                if (data.status === 'success') {
                    form.reset();
                }

            } catch (error) {
                console.error('Ошибка:', error);

                showAlert(
                    error.message?.includes('CSRF')
                        ? 'Ошибка безопасности. Обновите страницу.'
                        : 'Ошибка соединения с сервером.',
                    'error'
                );

            } finally {
                isSubmitting = false;
                if (submitBtn) submitBtn.disabled = false;
                if (btnText) btnText.style.opacity = '1';
                if (loader) loader.style.display = 'none';
            }
        });

        /* =======================
           ALERT
        ======================= */
        function showAlert(message, type = 'success') {
            if (!alertBox) {
                alert(message);
                return;
            }

            alertBox.textContent = message;
            alertBox.className = `alert alert-${type}`;
            alertBox.style.display = 'block';
            alertBox.style.opacity = '0';
            alertBox.style.transform = 'translateY(-20px)';

            requestAnimationFrame(() => {
                alertBox.style.transition = 'all 0.3s ease';
                alertBox.style.opacity = '1';
                alertBox.style.transform = 'translateY(0)';
            });

            setTimeout(() => {
                alertBox.style.opacity = '0';
                alertBox.style.transform = 'translateY(-20px)';
                setTimeout(() => {
                    alertBox.style.display = 'none';
                }, 300);
            }, 5000);
        }

    });
})();