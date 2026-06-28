from django.db import models

class Pattern(models.Model):
    pattern = models.CharField(max_length=9, unique=True)  # Паттерн 9 стикеров
    algorithm = models.TextField()  # Алгоритм сборки

    class Meta:
        indexes = [models.Index(fields=['pattern'])]  # Индекс для быстрого поиска по паттерну