namespace quickgo.Application.Features.Contactos.DTOs;

public class ContactoRequestDto {
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Cargo { get; set; }
    public string Telefono { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
}
