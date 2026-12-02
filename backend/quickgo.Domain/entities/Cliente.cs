namespace quickgo.Domain.entities;

public class Cliente : IEmpresaScoped {
    public Guid Id { get; set; }
    public Guid EmpresaId { get; set; }
    public string PrimerNombre { get; set; } = string.Empty;
    public string? SegundoNombre { get; set; }
    public string PrimerApellido { get; set; } = string.Empty;
    public string? SegundoApellido { get; set; }
    public string Telefono { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string TipoCliente { get; set; } = string.Empty;

    public string NombreCompleto {
        get {
            // Las adjudicaciones antiguas colocaban un guion en el apellido y el teléfono.
            var apellido = TipoCliente == "Empresa" && Telefono == "-" && PrimerApellido == "-"
                ? null
                : PrimerApellido;
            return string.Join(" ", new[] { PrimerNombre, SegundoNombre, apellido, SegundoApellido }
                .Select(parte => parte?.Trim())
                .Where(parte => !string.IsNullOrEmpty(parte)));
        }
    }
}
