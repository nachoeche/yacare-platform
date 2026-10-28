import { EmployeesPageClient } from "@/components/employees/employees-page-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listEmployees } from "@/modules/employees/service";
import { getResources } from "@/modules/resources/queries";

export default async function EmployeesPage() {
  const { company } = await getActiveCompany("employees.read");
  const [employees, resources] = await Promise.all([
    listEmployees(company.id),
    getResources(company.id),
  ]);

  return (
    <EmployeesPageClient
      companyName={company.name}
      employees={employees.map((employee) => ({
        id: employee.id,
        name: employee.name,
        documentType: employee.documentType,
        documentNumber: employee.documentNumber,
        position: employee.position,
        hireDate: employee.hireDate?.toISOString() ?? null,
        terminationDate: employee.terminationDate?.toISOString() ?? null,
        employmentType: employee.employmentType,
        bankName: employee.bankName,
        bankAccountType: employee.bankAccountType,
        bankAccountNumber: employee.bankAccountNumber,
        bankCbu: employee.bankCbu,
        bankAlias: employee.bankAlias,
        cost: employee.cost?.toString() ?? null,
        status: employee.status,
        notes: employee.notes,
        resource: employee.resource
          ? { id: employee.resource.id, name: employee.resource.name, type: employee.resource.type }
          : null,
        documents: employee.documents.map((document) => ({
          id: document.id,
          name: document.name,
          type: document.type,
          fileName: document.fileName,
          fileUrl: document.fileUrl,
          expiresAt: document.expiresAt?.toISOString() ?? null,
          notes: document.notes,
        })),
        responsibleOperationsCount: employee._count.responsibleOperations,
      }))}
      resources={resources
        .filter((resource) => resource.isActive)
        .map((resource) => ({ id: resource.id, name: resource.name, type: resource.type }))}
    />
  );
}
