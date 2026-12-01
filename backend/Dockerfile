FROM mcr.microsoft.com/dotnet/sdk:10.0.401 AS build
WORKDIR /src

COPY global.json ./
COPY quickgo.Domain/quickgo.Domain.csproj quickgo.Domain/
COPY quickgo.Application/quickgo.Application.csproj quickgo.Application/
COPY quickgo.Infrastructure/quickgo.Infrastructure.csproj quickgo.Infrastructure/
COPY quickgo.API/quickgo.API.csproj quickgo.API/
RUN dotnet restore quickgo.API/quickgo.API.csproj

COPY quickgo.Domain/ quickgo.Domain/
COPY quickgo.Application/ quickgo.Application/
COPY quickgo.Infrastructure/ quickgo.Infrastructure/
COPY quickgo.API/ quickgo.API/
RUN dotnet publish quickgo.API/quickgo.API.csproj -c Release --no-restore -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0.15-alpine3.24-extra AS runtime
WORKDIR /app
COPY --from=build /app/publish/ ./
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=12 \
    CMD wget -q -O /dev/null "http://127.0.0.1:${PORT:-8080}/health" || exit 1
ENTRYPOINT ["dotnet", "quickgo.API.dll"]
