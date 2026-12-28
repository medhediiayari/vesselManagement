import type { AuthContext } from '../access/auth-context';
import { CertificateTypesService } from './certificate-types.service';

const ctx = { userId: 'u1' } as AuthContext;

function setup(type: { isActive: boolean } | null, certificates: number) {
  const tx = {
    certificateType: {
      findUnique: jest.fn().mockResolvedValue(type && { id: 't1', code: 'T1', name: 'Type 1', validators: [], ...type }),
      update: jest.fn(),
      delete: jest.fn(),
    },
    certificate: { count: jest.fn().mockResolvedValue(certificates) },
  };
  const prisma = { serializable: (fn: (t: typeof tx) => unknown) => fn(tx) };
  const audit = { record: jest.fn() };
  const service = new CertificateTypesService(prisma as never, audit as never, {} as never, {} as never, {} as never);
  return { service, tx, audit };
}

describe('Retrait d’un type de certificat', () => {
  it('jamais utilisé : supprimé et audité', async () => {
    const { service, tx, audit } = setup({ isActive: true }, 0);
    await expect(service.removeType(ctx, 't1')).resolves.toEqual({ outcome: 'DELETED' });
    expect(tx.certificateType.delete).toHaveBeenCalledWith({ where: { id: 't1' } });
    expect(audit.record).toHaveBeenCalledWith(ctx, expect.objectContaining({ action: 'certificate_type.deleted' }), tx);
  });

  it('utilisé : désactivé, jamais supprimé (archivés compris dans le décompte)', async () => {
    const { service, tx, audit } = setup({ isActive: true }, 3);
    await expect(service.removeType(ctx, 't1')).resolves.toEqual({ outcome: 'DEACTIVATED' });
    expect(tx.certificate.count).toHaveBeenCalledWith({ where: { typeId: 't1' } });
    expect(tx.certificateType.update).toHaveBeenCalledWith({ where: { id: 't1' }, data: { isActive: false } });
    expect(tx.certificateType.delete).not.toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledTimes(1);
  });

  it('inconnu : introuvable', async () => {
    const { service } = setup(null, 0);
    await expect(service.removeType(ctx, 't1')).rejects.toThrow();
  });
});