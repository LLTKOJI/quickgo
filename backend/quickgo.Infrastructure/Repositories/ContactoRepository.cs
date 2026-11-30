using Microsoft.EntityFrameworkCore;
using quickgo.Application.Interfaces;
using quickgo.Domain.entities;
using quickgo.Infrastructure.Data;

namespace quickgo.Infrastructure.Repositories;

public class ContactoRepository : IContactoRepository {
    private readonly QuickGoDbContext _context;

    public ContactoRepository(QuickGoDbContext context) {
        _context = context;
    }

    public async Task<IEnumerable<Contacto>> ListarAsync(Guid empresaId, bool? activo) {
        var query = _context.Contactos.Where(c => c.EmpresaId == empresaId);
        if (activo.HasValue) {
            query = query.Where(c => c.Activo == activo.Value);
        }

        return await query
            .OrderBy(c => c.NombreCompleto)
            .ToListAsync();
    }

    public Task<Contacto?> GetByIdAsync(Guid empresaId, Guid id) =>
        _context.Contactos.FirstOrDefaultAsync(c => c.Id == id && c.EmpresaId == empresaId);

    public async Task<Contacto> AddAsync(Contacto contacto) {
        await _context.Contactos.AddAsync(contacto);
        await _context.SaveChangesAsync();
        return contacto;
    }

    public async Task UpdateAsync(Contacto contacto) {
        _context.Contactos.Update(contacto);
        await _context.SaveChangesAsync();
    }
}
