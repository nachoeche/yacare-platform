export type ModuleProvider = { key: string };
export type ModuleProviderLoader<TProvider extends ModuleProvider> = () => Promise<TProvider>;

export function createModuleProviderRegistry<TProvider extends ModuleProvider>(input: {
  moduleKey: string;
  loaders: Record<string, ModuleProviderLoader<TProvider>>;
}) {
  return {
    keys: Object.freeze(Object.keys(input.loaders)),

    has(providerKey: string) {
      return Object.prototype.hasOwnProperty.call(input.loaders, providerKey);
    },

    async load(providerKey: string): Promise<TProvider> {
      const loader = input.loaders[providerKey];
      if (!loader) {
        throw new Error(
          `El provider '${providerKey}' no está registrado para el módulo '${input.moduleKey}'.`
        );
      }

      const provider = await loader();
      if (provider.key !== providerKey) {
        throw new Error(
          `Provider inconsistente para '${input.moduleKey}': se esperaba '${providerKey}' y se cargó '${provider.key}'.`
        );
      }

      return provider;
    },
  };
}
