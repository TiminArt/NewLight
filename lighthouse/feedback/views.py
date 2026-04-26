from django.http import JsonResponse
from .models import Feedback
import re

def submit_feedback(request):
    if request.method == 'POST':
        fullname = request.POST.get('fullname', '').strip()
        phone = request.POST.get('phone', '').strip()
        email = request.POST.get('email', '').strip()
        contact_method = request.POST.get('contact_method', '').strip()
        message = request.POST.get('message', '').strip()

        # Простая проверка: телефон не пустой и содержит хотя бы одну цифру
        if not phone or not re.search(r'\d', phone):
            return JsonResponse({'status': 'error', 'message': 'Некорректный формат телефона'}, status=400)

        # Создаем запись в базе
        Feedback.objects.create(
            fullname=fullname,
            phone=phone,
            email=email,
            contact_method=contact_method,
            message=message
        )

        return JsonResponse({'status': 'success', 'message': 'Спасибо за отзыв!'})

    return JsonResponse({'status': 'error', 'message': 'Неверный метод запроса'}, status=400)