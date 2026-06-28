from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from api.models import Pattern
import numpy as np 

RUBIK_PALETTE = [
  { "name": 'Blue',   "rgb": [0, 0, 255],   "letter": 'B' },
  { "name": 'Red',    "rgb": [255, 0, 0],   "letter": 'R' },
  { "name": 'Orange', "rgb": [255, 88, 0],  "letter": 'O' },
  { "name": 'Yellow', "rgb": [255, 213, 0], "letter": 'Y' },
  { "name": 'White',  "rgb": [255, 255, 255],"letter": 'W' },
]

RUBIK_LOOKUP = {
    tuple(c["rgb"]): c["letter"]
    for c in RUBIK_PALETTE
}

class ProcessImageView(APIView):
    def post(self, request):
        pixel_array = request.data.get('pixelData')  # Uint8ClampedArray как list
        width = int(request.data.get('width'))
        height = int(request.data.get('height'))

        if not pixel_array or not width or not height:
            return Response({'error': 'Invalid data'}, status=status.HTTP_400_BAD_REQUEST)
        
        
        pixels = np.array(pixel_array, dtype=np.uint8).reshape((height, width, 4))  # RGBA

        results = []
        for cube_y in range(0, height, 3):
            for cube_x in range(0, width, 3):
                # Извлекаем 3x3 кубик (только RGB, игнор A)
                cube = pixels[cube_y:cube_y+3, cube_x:cube_x+3, :3]
                # Преобразуем в паттерн (9 букв, по цветам)
                pattern = ''
                for row in cube.reshape(9, 3):  # Flatten to 9 stickers
                    r, g, b = row
                    pattern += RUBIK_LOOKUP[(r, g, b)]


                # Поиск в БД
                try:
                    alg = Pattern.objects.get(pattern=pattern).algorithm
                except Pattern.DoesNotExist:
                    alg = 'Not found'
                
                results.append({'pattern': pattern, 'algorithm': alg})

        return Response({'results': results})