using System.Text;
using Microsoft.EntityFrameworkCore;
using quickgo.Application.Interfaces;
using quickgo.Domain.entities;
using quickgo.Infrastructure.Data;

namespace quickgo.Infrastructure.Repositories;

public class ClienteRepository : IClienteRepository {
    // Bloque Unicode de marcas diacríticas combinantes usado por los nombres latinos en NFD.
    private static readonly string MarcasDiacriticas = new(Enumerable.Range(0x0300, 0x70)
        .Select(codigo => (char)codigo).ToArray());
    private readonly QuickGoDbContext _context;

    public ClienteRepository(QuickGoDbContext context) {
        _context = context;
    }

    public async Task<IEnumerable<Cliente>> BuscarAsync(Guid empresaId, string? buscar) {
        var terminos = buscar?.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries) ?? [];
        // Los valores text de PostgreSQL no admiten el carácter nulo.
        if (terminos.Any(termino => termino.Contains('\0'))) {
            return [];
        }

        IQueryable<Cliente> clientes = _context.Clientes;
        var buscarEnPostgres = terminos.Length > 0 && _context.Database.IsNpgsql();
        if (buscarEnPostgres) {
            clientes = _context.Clientes.FromSql($"""
                SELECT c.*
                FROM clientes AS c
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM unnest({terminos}) AS termino(texto)
                    WHERE strpos(
                        lower(translate(normalize(concat_ws(' ', c.primer_nombre, c.segundo_nombre,
                            c.primer_apellido, c.segundo_apellido, c.telefono), NFD), {MarcasDiacriticas}, '')),
                        lower(translate(normalize(termino.texto, NFD), {MarcasDiacriticas}, ''))
                    ) = 0
                )
                """);
        }

        var resultados = await clientes.AsNoTracking()
            .Where(c => c.EmpresaId == empresaId)
            .OrderBy(c => c.PrimerNombre)
            .ThenBy(c => c.PrimerApellido)
            .ToListAsync();

        if (buscarEnPostgres || terminos.Length == 0) {
            return resultados;
        }

        var terminosNormalizados = terminos.Select(NormalizarBusqueda).ToArray();
        return resultados.Where(c => {
            var texto = NormalizarBusqueda(string.Join(" ", c.PrimerNombre, c.SegundoNombre,
                c.PrimerApellido, c.SegundoApellido, c.Telefono));
            return terminosNormalizados.All(t => texto.Contains(t, StringComparison.Ordinal));
        }).ToList();
    }

    private static string NormalizarBusqueda(string texto) =>
        string.Concat(texto.Normalize(NormalizationForm.FormD).Where(c => !MarcasDiacriticas.Contains(c)))
            .ToLowerInvariant();

    public async Task<Cliente?> GetByIdAsync(Guid empresaId, Guid id) {
        return await _context.Clientes.FirstOrDefaultAsync(c => c.Id == id && c.EmpresaId == empresaId);
    }

    public async Task<Cliente> AddAsync(Cliente cliente) {
        await _context.Clientes.AddAsync(cliente);
        await _context.SaveChangesAsync();
        return cliente;
    }

    public async Task UpdateAsync(Cliente cliente) {
        _context.Clientes.Update(cliente);
        await _context.SaveChangesAsync();
    }
}
