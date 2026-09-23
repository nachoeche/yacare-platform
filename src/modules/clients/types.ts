export type CreateClientInput = {
  companyId: string;
  name: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  notes?: string;
};

export type UpdateClientInput = {
  companyId: string;
  clientId: string;
  name: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  notes?: string;
  isActive?: boolean;
};