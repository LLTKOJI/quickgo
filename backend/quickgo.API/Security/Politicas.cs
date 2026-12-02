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
    public const string OperacionTransportista = nameof(OperacionTransportista);
    public const string OperacionEmpresas = nameof(OperacionEmpresas);
    public const string EnviosLectura = nameof(EnviosLectura);

    public static void Registrar(AuthorizationOptions options) {
        options.AddPolicy(EmpresaContratante, p => p
            .RequireRole(Roles.Admin, Roles.Contratante)
            .RequireClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Contratante)));

        options.AddPolicy(EmpresaTransportista, p => p
            .RequireRole(Roles.Admin, Roles.Despachador)
            .RequireClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Transportista)));

        options.AddPolicy(OperacionTransportista, p => p
            .RequireRole(Roles.Admin, Roles.Despachador, Roles.Conductor)
            .RequireClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Transportista)));

        options.AddPolicy(OperacionEmpresas, p => p.RequireAuthenticatedUser()
            .RequireAssertion(ctx =>
                (ctx.User.HasClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Transportista))
                    && (ctx.User.IsInRole(Roles.Admin) || ctx.User.IsInRole(Roles.Despachador))) ||
                (ctx.User.HasClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Contratante))
                    && (ctx.User.IsInRole(Roles.Admin) || ctx.User.IsInRole(Roles.Contratante)))));

        options.AddPolicy(EnviosLectura, p => p.RequireAuthenticatedUser()
            .RequireAssertion(ctx =>
                (ctx.User.HasClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Transportista))
                    && (ctx.User.IsInRole(Roles.Admin) || ctx.User.IsInRole(Roles.Despachador) || ctx.User.IsInRole(Roles.Conductor))) ||
                (ctx.User.HasClaim(ClaimNames.TipoEmpresa, nameof(TipoEmpresa.Contratante))
                    && (ctx.User.IsInRole(Roles.Admin) || ctx.User.IsInRole(Roles.Contratante)))));
    }
}
