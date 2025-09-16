# Docker compose && Neo4J

# Autor
**Diego Alejandro Gil Otálora**  
Código: 202222152  
Universidad Pedagógica y Tecnológica de Colombia  
Ingeniería de Sistemas y Computación - Sistemas Distribuidos  
Tunja, 2025  

---

# USANDO RED BRIDGE (Por defecto)
```
services:
  diego_neo4j:
    image: neo4j:latest
    container_name: neo4j_db_7
    restart: always
    environment:
      - NEO4J_AUTH=${NEO4J_USER}/${NEO4J_PASSWORD}
    ports:
      - "7474:7474"
      - "7687:7687"
    volumes:
      - neo4j_data:/data
      - ./import:/import

  backend:
    build: ./backend
    container_name: express_backend
    restart: always
    depends_on:
      - diego_neo4j
    env_file:
      - .env
    ports:
      - "${EXPRESS_PORT}:3000"

volumes:
  neo4j_data:

```
## GET funcionando
![alt text](image.png)


## POST funcionando

![alt text](image-1.png)

En mi caso la conexión sí funcionó desde la primera parte, porque Docker Compose automáticamente crea una red bridge y habilita la resolución de nombres de servicio. Aunque yo no declarara la red explícitamente, express_backend pudo encontrar a diego_neo4j. Si en lugar de Compose hubiera usado docker run manual, la conexión no habría funcionado hasta crear una red custom.


# USANDO RED USER-DEFINED

```
version: "3.9"

services:
  neo4j_db:
    image: neo4j:5
    container_name: neo4j_db
    environment:
      - NEO4J_AUTH=${NEO4J_USER}/${NEO4J_PASSWORD}
    ports:
      - "7687:7687"
      - "7474:7474"
    networks:
      - my_net

  express_backend:
    build: .
    container_name: express_backend
    depends_on:
      - neo4j_db
    ports:
      - "${EXPRESS_PORT}:3000"
    networks:
      - my_net

networks:
  my_net:
    driver: bridge


```

![alt text](image-3.png)

Se evidencia que la red se creo correctamente

- Endpoints funcionando correctamente
![alt text](image-4.png)

![alt text](image-5.png)


## ¿QUE RED ES MÀS PRÀCTICA PARA PROYECTOS DISTRIBUIDOS?


La red `user-defined` es mas pràctica ya que permite usar nombres de servicio en lugar de IP`s, tiene DNS interno entre contenedores y es mas segura y flexible.