using Microsoft.AspNetCore.Authorization;
using quickgo.Domain.Constants;
using quickgo.Domain.enums;

namespace quickgo.API.Security;

/// <summary>
/// Políticas que combinan rol + tipo de empresa (claim "tipoEmpresa" del JWT).
/// El registro crea al primer usuario como Admin en ambos tipos de empresa, así que
/// el rol solo no alcanza para saber si puede publicar o pujar.
/// </summary>
public static class Politicas {
    /// <summary>Empresa cliente: su Admin o sus usuarios Contratante (publicar, adjudicar, cancelar).</summary>
    public const string EmpresaContratante = nameof(EmpresaContratante);

    /// <summary>Empresa transportista: Admin o Despachador (ver abiertas, pujar, retirar).</summary>
    public const string EmpresaTransportista = nameof(EmpresaTransportista);

    public static void Registrar(AuthorizationOptions options) {
        options.AddPolicy(EmpresaContratante, p => p
            .RequireRole(Roles.Admin, Roles.Contratante)
            .RequireClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Contratante)));

        options.AddPolicy(EmpresaTransportista, p => p
            .RequireRole(Roles.Admin, Roles.Despachador)
            .RequireClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Transportista)));
    }
}
