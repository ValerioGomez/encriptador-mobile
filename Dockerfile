# Imagen base oficial de Node.js (versión LTS)
FROM node:20-alpine

# Crear directorio de trabajo en el contenedor
WORKDIR /app

# Instalar herramientas del sistema necesarias para compilar/instalar dependencias nativas si fuera necesario
RUN apk add --no-cache bash git

# Copiar los archivos de configuración de dependencias
COPY package*.json ./

# Instalar dependencias del proyecto (incluyendo dependencias nativas de Expo)
RUN npm install

# Copiar todo el código fuente del proyecto al contenedor
COPY . .

# Exponer los puertos necesarios para Expo CLI, el bundler de Metro y Expo Go
EXPOSE 8081

# Iniciar la aplicación exponiendo el servidor de Metro a la red local
CMD ["npx", "expo", "start", "--host", "lan"]
