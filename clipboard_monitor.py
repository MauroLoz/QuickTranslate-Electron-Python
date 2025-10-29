# Importaciones necesarias
import json 
import sys
from api_connector import traducir

# Funcion traducir
def traducir_y_responder(texto_a_traducir, lang_destino):

    if not texto_a_traducir or len(texto_a_traducir) == 0:
        return
        
    # llamado a funcion de traducir
    traduccion = traducir(texto_a_traducir, lang_origen='auto', lang_destino="es")  
    
    # payload para front
    payload = {
        "event": "translation_result",
        "original_text": texto_a_traducir,
        "translation": traduccion
    }
    
    # Enviamos el payload
    print(json.dumps(payload), flush=True) 

# Funcion respuesta a traducir 
def traducir_respuesta_y_salir(texto, lang_destino):

     # llamado a funcion de traducir
    traduccion_final = traducir(texto, lang_origen='auto', lang_destino=lang_destino)
    
    # Imprimer resultado final
    print(traduccion_final, flush=True)


# Ejecucion Incial
if __name__ == '__main__':
    if len(sys.argv) >= 3:
        text_to_translate = sys.argv[1]
        target_language = sys.argv[2] 
        
        # Si el tercer argumento es el flag '--response', es una traducción de respuesta.
        if len(sys.argv) > 3 and sys.argv[3] == '--response':
            # Ejecutar Traducción de Respuesta
            traducir_respuesta_y_salir(text_to_translate, target_language)
        else:
            # Ejecutar Traducción Principal (Ctrl+T)
            traducir_y_responder(text_to_translate, target_language)
            
    else:
        sys.stderr.write("Python script launched without sufficient arguments (expected text and target language). Exiting.\n")
        sys.exit(0)