# Importaciones necesarias
import sys
from googletrans import Translator

# Asumiendo que 'translator' está inicializado
translator = Translator(service_urls=[
      'translate.google.com',
      'translate.google.co.kr',
      'translate.google.co.in',
    ])

# Funcion para traducir
def traducir(texto, lang_origen='auto', lang_destino='es'):

    print("DEBUG: Texto a traducir:", texto, file=sys.stderr)
    print("DEBUG: Idioma de origen:", lang_origen, file=sys.stderr)
    print("DEBUG: Idioma de destino:", lang_destino, file=sys.stderr)
    # No hay texto a traducir
    if not texto:
        return ""

    # Hacemos la traduccion del texto
    traduccion_obj = translator.translate(
        texto, 
        src=lang_origen, 
        dest=lang_destino
    )

    # Retornamos el texto traducido
    return traduccion_obj.text
