# Stage 1: Build Frontend (React 19 + Vite)
FROM node:22-alpine AS frontend_build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=/api
RUN npm run build

# Stage 2: Publish Backend (ASP.NET Core 9)
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS backend_build
WORKDIR /src/backend/ClinicBooking.Api
COPY backend/ClinicBooking.Api/ClinicBooking.Api.csproj ./
RUN dotnet restore ClinicBooking.Api.csproj
COPY backend/ClinicBooking.Api/ ./
RUN dotnet publish ClinicBooking.Api.csproj -c Release -o /app/publish /p:UseAppHost=false --no-restore \
    && rm -f /app/publish/appsettings.Development.json /app/publish/.env /app/publish/.env.local

# Stage 3: Runtime (Linux + fonts cho QuestPDF tieng Viet)
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-liberation fonts-dejavu-core tzdata \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/*

COPY --from=backend_build /app/publish ./
COPY --from=frontend_build /src/frontend/dist ./wwwroot

ENV ASPNETCORE_ENVIRONMENT=Production
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec dotnet ClinicBooking.Api.dll --urls http://0.0.0.0:${PORT:-8080}"]
