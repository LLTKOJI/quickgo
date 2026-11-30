namespace quickgo.Domain.entities;

public class Contacto : IEmpresaScoped {
    public Guid Id { get; set; }
    public Guid EmpresaId { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Cargo { get; set; }
    public string Telefono { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool Activo { get; set; } = true;
}
