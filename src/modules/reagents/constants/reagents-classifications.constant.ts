import { ReagentClassification } from '../schemas/reagent.schema.js';

export interface ClassificationMeta {
    slug: ReagentClassification;
    title: string;
}

/** Metadatos estáticos de las categorías de ofertas turísticas. */
export const CLASSIFICATIONS_META: Record<ReagentClassification, ClassificationMeta> = {
    'acidos': {
        slug: 'acidos',
        title: 'Ácidos (Inorgánicos y Orgánicos)',
    },
    'oxidantes': {
        slug: 'oxidantes',
        title: 'Oxidantes (y Peróxidos-Nitratos)',
    },
    'cancerigenosToxicosInflamables': {
        slug: 'cancerigenosToxicosInflamables',
        title: 'Cancerígenos - Tóxicos - Inflamables',
    },
    'sales': {
        slug: 'sales',
        title: 'Sales (Inorgánicas y Orgánicas)',
    },
    'sulfatosSulfitos': {
        slug: 'sulfatosSulfitos',
        title: 'Sulfatos y Sulfitos (Piso 1)',
    },
    'basesOxidosMetales': {
        slug: 'basesOxidosMetales',
        title: 'Bases, Óxidos y Metales (Inorgánicos)',
    },
    'solidosOrganicosColorantesInertes': {
        slug: 'solidosOrganicosColorantesInertes',
        title: 'Sólidos Orgánicos, Colorantes e Inertes',
    },
};

export const CLASSIFICATIONS_LIST: ClassificationMeta[] = Object.values(CLASSIFICATIONS_META);
