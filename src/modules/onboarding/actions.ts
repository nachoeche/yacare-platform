/**
 * @deprecated La creación de empresas desde onboarding público fue deshabilitada en P3.31.
 * Las nuevas empresas deben crearse mediante el servicio controlado de provisioning del Control Plane.
 */
export async function createInitialCompany(): Promise<never> {
  throw new Error(
    "La creación pública de empresas está deshabilitada. Utilice el Control Plane de Yacaré."
  );
}
