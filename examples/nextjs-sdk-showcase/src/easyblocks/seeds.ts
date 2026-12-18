import {
  buildRichTextNoCodeEntry,
  type Document,
  type NoCodeComponentEntry,
  type Template,
} from "@lololabs/easyblocks-core";
import { deepClone, uniqueId } from "@lololabs/easyblocks-utils";
import { THUMBNAILS } from "./thumbnails";

function localizedText(id: string, en: string, es: string) {
  return {
    id: `local.${id}`,
    widgetId: "@easyblocks/local-text",
    value: {
      "en-US": en,
      "es-ES": es,
    },
  };
}

function colorToken(tokenId: string, value: string) {
  return { tokenId, value, widgetId: "@easyblocks/color" };
}

function spaceToken(tokenId: string, value: string) {
  return { tokenId, value, widgetId: "@easyblocks/space" };
}

export type PaletteCategory =
  | "Layout & Navigation"
  | "Heroes & Media"
  | "Composable Grids"
  | "Content & Proof"
  | "Conversion & Utility";

export interface PaletteCatalogItem {
  id: string;
  label: string;
  category: PaletteCategory;
  description: string;
  badge?: string;
  thumbnail: string;
  entry: NoCodeComponentEntry;
}

export const PALETTE_CATALOG: PaletteCatalogItem[] = [
  {
    id: "tpl_navbar",
    label: "Navbar Header",
    category: "Layout & Navigation",
    description: "Brand mark, navigation links, and primary CTA pill.",
    thumbnail: THUMBNAILS.navbar,
    entry: {
      _id: "tpl_navbar_entry",
      _component: "NavbarHeader",
      backgroundColor: colorToken("paper", "#ffffff"),
      brand: localizedText("tpl_nav_b", "LOLOLabs", "LOLOLabs"),
      link1: localizedText("tpl_nav_1", "Overview", "Resumen"),
      link2: localizedText("tpl_nav_2", "Architecture", "Arquitectura"),
      link3: localizedText("tpl_nav_3", "Pricing", "Precios"),
      link4: localizedText("tpl_nav_4", "Changelog", "Cambios"),
      ctaLabel: localizedText(
        "tpl_nav_cta",
        "Install v1.0.0",
        "Instalar v1.0.0"
      ),
    },
  },
  {
    id: "tpl_hero_banner",
    label: "Editorial Hero",
    category: "Heroes & Media",
    description: "High-impact headline, eyebrow, and dual action buttons.",
    thumbnail: THUMBNAILS.hero,
    entry: {
      _id: "tpl_hero_entry",
      _component: "HeroBanner",
      align: "left",
      contentPosition: "center-left",
      minHeight: 420,
      showSecondaryCta: true,
      headlineFont: { tokenId: "display" },
      backgroundColor: colorToken("obsidian", "#111318"),
      padding: spaceToken("80", "80px"),
      eyebrow: localizedText("tpl_hero_e", "NEW SECTION", "NUEVA SECCIÓN"),
      headline: localizedText(
        "tpl_hero_h",
        "Compose modular narratives with live tokens.",
        "Compón narrativas modulares con tokens en vivo."
      ),
      subheadline: localizedText(
        "tpl_hero_s",
        "Switch surfaces, typography, and spacing in the Studio inspector.",
        "Cambia superficies, tipografía y espaciado en el inspector Studio."
      ),
      ctaLabel: localizedText(
        "tpl_hero_c",
        "Primary Action",
        "Acción principal"
      ),
      secondaryLabel: localizedText("tpl_hero_sc", "Inspect Docs", "Ver docs"),
    },
  },
  {
    id: "tpl_split_feature",
    label: "Split Media Feature",
    category: "Heroes & Media",
    description: "Side-by-side copy, check bullets, and blueprint visual.",
    thumbnail: THUMBNAILS.splitFeature,
    entry: {
      _id: "tpl_split_entry",
      _component: "SplitFeature",
      layout: "media-right",
      backgroundColor: colorToken("paper", "#ffffff"),
      padding: spaceToken("64", "64px"),
      eyebrow: localizedText("tpl_sp_e", "BRIDGE PIPELINE", "PUENTE ZERO-COPY"),
      heading: localizedText(
        "tpl_sp_h",
        "Shared-memory rAF bridge with zero JSON cloning.",
        "Puente rAF compartido sin serialización JSON."
      ),
      body: localizedText(
        "tpl_sp_b",
        "On same-origin iframes, Studio pushes state references straight into CanvasRuntimeStore once per animation frame.",
        "En iframes del mismo origen, Studio envía referencias directas por cuadro."
      ),
      bullet1: localizedText(
        "tpl_sp_b1",
        "Falls back gracefully to postMessage cross-origin",
        "Fallback automático a postMessage en otro origen"
      ),
      bullet2: localizedText(
        "tpl_sp_b2",
        "Deterministic cleanup on unmount",
        "Limpieza determinista al desmontar"
      ),
      bullet3: localizedText(
        "tpl_sp_b3",
        "Unrelated sibling blocks stay memoized",
        "Los bloques hermanos permanecen memoizados"
      ),
      ctaLabel: localizedText(
        "tpl_sp_cta",
        "Read Bridge Spec",
        "Ver especificación"
      ),
      caption: localizedText(
        "tpl_sp_cap",
        "Diagram rendered cleanly via renderBox + getSectionPaintStyle",
        "Diagrama renderizado con renderBox + getSectionPaintStyle"
      ),
    },
  },
  {
    id: "tpl_feature_grid",
    label: "Feature Grid",
    category: "Composable Grids",
    description: "Responsive grid of draggable nested FeatureCard blocks.",
    badge: "Nested DnD",
    thumbnail: THUMBNAILS.featureGrid,
    entry: {
      _id: "tpl_fgrid_entry",
      _component: "FeatureGrid",
      columns: { $res: true, xl: "3", md: "2", xs: "1" },
      cardGap: spaceToken("16", "16px"),
      headingFont: { tokenId: "heading" },
      backgroundColor: colorToken("alabaster", "#f8f7f4"),
      padding: spaceToken("64", "64px"),
      heading: localizedText(
        "tpl_fg_h",
        "Architectural primitives",
        "Primitivas arquitectónicas"
      ),
      intro: localizedText(
        "tpl_fg_i",
        "Drag individual cards horizontally or add more cards directly inside this grid.",
        "Arrastra las tarjetas horizontalmente o añade nuevas."
      ),
      cards: [
        {
          _id: "tpl_fg_c1",
          _component: "FeatureCard",
          icon: "zap",
          highlight: false,
          borderRadius: 8,
          badge: localizedText("tpl_fg_c1_b", "01", "01"),
          title: localizedText(
            "tpl_fg_c1_t",
            "Zero-Copy Sync",
            "Zero-Copy Sync"
          ),
          body: localizedText(
            "tpl_fg_c1_bo",
            "Same-origin shared memory sync eliminates heavy cloning.",
            "Sincronización compartida en mismo origen."
          ),
        },
        {
          _id: "tpl_fg_c2",
          _component: "FeatureCard",
          icon: "layers",
          highlight: true,
          borderRadius: 8,
          badge: localizedText("tpl_fg_c2_b", "02", "02"),
          title: localizedText("tpl_fg_c2_t", "Container Fit", "Contenedor"),
          body: localizedText(
            "tpl_fg_c2_bo",
            "heightMode='container' respects surrounding app shells.",
            "heightMode='container' se adapta al contenedor."
          ),
        },
        {
          _id: "tpl_fg_c3",
          _component: "FeatureCard",
          icon: "shield",
          highlight: false,
          borderRadius: 8,
          badge: localizedText("tpl_fg_c3_b", "03", "03"),
          title: localizedText("tpl_fg_c3_t", "SSR IndexedDB", "IndexedDB SSR"),
          body: localizedText(
            "tpl_fg_c3_bo",
            "Local persistence with automatic Map fallback on server.",
            "Persistencia local con fallback en servidor."
          ),
        },
      ],
    },
  },
  {
    id: "tpl_pricing_section",
    label: "Pricing Grid",
    category: "Composable Grids",
    description:
      "Multi-tier pricing section with draggable PricingTierCard items.",
    badge: "Nested DnD",
    thumbnail: THUMBNAILS.pricing,
    entry: {
      _id: "tpl_pricing_entry",
      _component: "PricingSection",
      columns: { $res: true, xl: "3", md: "2", xs: "1" },
      backgroundColor: colorToken("paper", "#ffffff"),
      padding: spaceToken("64", "64px"),
      eyebrow: localizedText("tpl_pr_e", "MODULAR SDK", "SDK MODULAR"),
      heading: localizedText(
        "tpl_pr_h",
        "Install only what each route needs",
        "Instala solo lo que cada ruta necesita"
      ),
      intro: localizedText(
        "tpl_pr_i",
        "Select or drag individual tier cards inside the canvas to reorder plans.",
        "Selecciona o arrastra las tarjetas de plan dentro del lienzo."
      ),
      tiers: [
        {
          _id: "tpl_pr_t1",
          _component: "PricingTierCard",
          featured: false,
          name: localizedText(
            "tpl_pr_t1_n",
            "@lololabs/easyblocks-core",
            "@lololabs/easyblocks-core"
          ),
          price: localizedText("tpl_pr_t1_p", "Free", "Gratis"),
          period: localizedText(
            "tpl_pr_t1_pe",
            "AGPL-3.0-only",
            "AGPL-3.0-only"
          ),
          summary: localizedText(
            "tpl_pr_t1_s",
            "Compiler, <Easyblocks />, renderBox, and IndexedDBBackend.",
            "Compilador, <Easyblocks />, renderBox e IndexedDBBackend."
          ),
          feature1: localizedText(
            "tpl_pr_t1_f1",
            "React 16.8–19 peer deps",
            "React 16.8–19"
          ),
          feature2: localizedText(
            "tpl_pr_t1_f2",
            "Offscreen paint containment",
            "Contención offscreen"
          ),
          feature3: localizedText(
            "tpl_pr_t1_f3",
            "NodeNext + Bundler types",
            "Tipos NodeNext + Bundler"
          ),
          ctaLabel: localizedText(
            "tpl_pr_t1_c",
            "Use in Production",
            "Usar en producción"
          ),
        },
        {
          _id: "tpl_pr_t2",
          _component: "PricingTierCard",
          featured: true,
          name: localizedText(
            "tpl_pr_t2_n",
            "@lololabs/easyblocks-canvas",
            "@lololabs/easyblocks-canvas"
          ),
          price: localizedText("tpl_pr_t2_p", "29.7 KB", "29.7 KB"),
          period: localizedText(
            "tpl_pr_t2_pe",
            "standalone .tgz",
            ".tgz autónomo"
          ),
          summary: localizedText(
            "tpl_pr_t2_s",
            "Isolated iframe runtime with zero editor or form overhead.",
            "Runtime de iframe aislado sin sobrecarga del editor."
          ),
          feature1: localizedText(
            "tpl_pr_t2_f1",
            "WeakMap Stitches cache",
            "Caché WeakMap Stitches"
          ),
          feature2: localizedText(
            "tpl_pr_t2_f2",
            "CanvasRuntimeStore selectors",
            "CanvasRuntimeStore selectivo"
          ),
          feature3: localizedText(
            "tpl_pr_t2_f3",
            "No styled-components needed",
            "Sin styled-components"
          ),
          ctaLabel: localizedText(
            "tpl_pr_t2_c",
            "Mount on /canvas",
            "Montar en /canvas"
          ),
        },
        {
          _id: "tpl_pr_t3",
          _component: "PricingTierCard",
          featured: false,
          name: localizedText(
            "tpl_pr_t3_n",
            "@lololabs/easyblocks-editor",
            "@lololabs/easyblocks-editor"
          ),
          price: localizedText("tpl_pr_t3_p", "Studio", "Studio"),
          period: localizedText(
            "tpl_pr_t3_pe",
            "+ classic fallback",
            "+ opción classic"
          ),
          summary: localizedText(
            "tpl_pr_t3_s",
            "Full visual editor with bundled design system & idle autosave.",
            "Editor visual completo con sistema de diseño integrado."
          ),
          feature1: localizedText(
            "tpl_pr_t3_f1",
            "Zero-reload page switching",
            "Cambio sin recarga"
          ),
          feature2: localizedText(
            "tpl_pr_t3_f2",
            "flushSave() + documentRevision",
            "flushSave() + documentRevision"
          ),
          feature3: localizedText(
            "tpl_pr_t3_f3",
            "Container heightMode support",
            "Soporte heightMode container"
          ),
          ctaLabel: localizedText(
            "tpl_pr_t3_c",
            "Embed in /studio",
            "Integrar en /studio"
          ),
        },
      ],
    },
  },
  {
    id: "tpl_metrics_strip",
    label: "Metrics KPI Strip",
    category: "Content & Proof",
    description: "Three architectural telemetry metrics with editable labels.",
    thumbnail: THUMBNAILS.metrics,
    entry: {
      _id: "tpl_metrics_entry",
      _component: "MetricsStrip",
      columns: { $res: true, xl: "3", xs: "1" },
      backgroundColor: colorToken("paper", "#ffffff"),
      padding: spaceToken("48", "48px"),
      sectionTitle: localizedText(
        "tpl_m_t",
        "KEY BENCHMARKS",
        "MÉTRICAS CLAVE"
      ),
      metric1Value: localizedText("tpl_m_1v", "0 ms", "0 ms"),
      metric1Label: localizedText(
        "tpl_m_1l",
        "Iframe reload on switch",
        "Recarga al cambiar"
      ),
      metric2Value: localizedText("tpl_m_2v", "29.7 KB", "29.7 KB"),
      metric2Label: localizedText(
        "tpl_m_2l",
        "Canvas runtime footprint",
        "Peso del runtime"
      ),
      metric3Value: localizedText("tpl_m_3v", "React 19", "React 19"),
      metric3Label: localizedText(
        "tpl_m_3l",
        "ESM, CJS & NodeNext verified",
        "Verificado en Node 24 + TS 5"
      ),
    },
  },
  {
    id: "tpl_rich_content",
    label: "Rich Text Article",
    category: "Content & Proof",
    description:
      "Double-click inside the canvas to edit formatted Slate rich text.",
    badge: "Inline Rich Text",
    thumbnail: THUMBNAILS.richText,
    entry: {
      _id: "tpl_rich_entry",
      _component: "RichContentSection",
      maxWidth: 720,
      backgroundColor: colorToken("stone", "#efede7"),
      padding: spaceToken("48", "48px"),
      eyebrow: localizedText(
        "tpl_rc_e",
        "INLINE RICH TEXT · DOUBLE-CLICK TO EDIT",
        "TEXTO ENRIQUECIDO · DOBLE CLIC PARA EDITAR"
      ),
      content: [
        buildRichTextNoCodeEntry({
          text: "Double-click this paragraph directly inside the Studio canvas to test inline WYSIWYG Slate editing powered by @easyblocks/rich-text. Changes propagate instantaneously across the shared-memory bridge.",
          locale: "en-US",
          color: "obsidian",
          font: "body",
        }),
      ],
    },
  },
  {
    id: "tpl_testimonial",
    label: "Customer Quote",
    category: "Content & Proof",
    description: "Editorial blockquote card for customer validation.",
    thumbnail: THUMBNAILS.testimonial,
    entry: {
      _id: "tpl_quote_entry",
      _component: "TestimonialSection",
      backgroundColor: colorToken("sage", "#e6efe8"),
      padding: spaceToken("48", "48px"),
      badge: localizedText("tpl_qt_b", "PRODUCTION FEEDBACK", "TESTIMONIO"),
      quote: localizedText(
        "tpl_qt_q",
        "Moving from Swell Easyblocks to the LOLOLabs SDK gave us React 19 support, a 29.7 KB canvas bundle, and zero-reload multi-page switching out of the box.",
        "Pasar de Swell Easyblocks a LOLOLabs SDK nos dio soporte React 19, un lienzo de 29.7 KB y cambio multipágina sin recargas."
      ),
      authorName: localizedText(
        "tpl_qt_n",
        "Platform Architecture Team",
        "Equipo de Plataforma"
      ),
      authorRole: localizedText(
        "tpl_qt_r",
        "Design Systems",
        "Sistemas de Diseño"
      ),
      company: localizedText(
        "tpl_qt_c",
        "LOLOLabs Showcase",
        "LOLOLabs Showcase"
      ),
    },
  },
  {
    id: "tpl_faq_accordion",
    label: "FAQ List",
    category: "Content & Proof",
    description: "Vertical stack of draggable nested FaqItem blocks.",
    badge: "Nested DnD",
    thumbnail: THUMBNAILS.faq,
    entry: {
      _id: "tpl_faq_entry",
      _component: "FaqAccordion",
      backgroundColor: colorToken("alabaster", "#f8f7f4"),
      padding: spaceToken("64", "64px"),
      heading: localizedText(
        "tpl_fq_h",
        "Common Builder Questions",
        "Preguntas frecuentes"
      ),
      intro: localizedText(
        "tpl_fq_i",
        "Select any FAQ row in the canvas to drag vertically, duplicate, or add new questions.",
        "Selecciona cualquier fila en el lienzo para arrastrar verticalmente o duplicar."
      ),
      items: [
        {
          _id: "tpl_fq_1",
          _component: "FaqItem",
          question: localizedText(
            "tpl_fq_1q",
            "Can I drag sections both from the sidebar and directly inside the canvas?",
            "¿Puedo arrastrar secciones desde el panel izquierdo y dentro del lienzo?"
          ),
          answer: localizedText(
            "tpl_fq_1a",
            "Yes. Drag any card from the left Components tab onto a canvas drop zone to insert it, drag Layers to reorder sections, or drag cards/tiers/FAQ items directly inside the iframe.",
            "Sí. Arrastra desde el panel izquierdo, reordena desde Capas o mueve bloques directamente dentro del iframe."
          ),
        },
        {
          _id: "tpl_fq_2",
          _component: "FaqItem",
          question: localizedText(
            "tpl_fq_2",
            "Why doesn't switching between Home, Pricing, and Changelog reload the iframe?",
            "¿Por qué cambiar entre Home, Pricing y Changelog no recarga el iframe?"
          ),
          answer: localizedText(
            "tpl_fq_2a",
            "Studio flushes pending edits with window.editorWindowAPI.flushSave() and updates documentId in-place, resetting CompilationCache and EditorHistory while keeping #shopstory-canvas alive.",
            "Studio guarda con flushSave() y cambia documentId en el lugar manteniendo vivo #shopstory-canvas."
          ),
        },
      ],
    },
  },
  {
    id: "tpl_callout",
    label: "Launch Callout",
    category: "Conversion & Utility",
    description: "Bold accent callout banner persisted in IndexedDB.",
    thumbnail: THUMBNAILS.callout,
    entry: {
      _id: "tpl_callout_entry",
      _component: "CalloutBanner",
      backgroundColor: colorToken("vermilion", "#e04826"),
      padding: spaceToken("48", "48px"),
      badge: localizedText("tpl_ca_b", "CALLOUT", "DESTACADO"),
      heading: localizedText(
        "tpl_ca_h",
        "Ready to inspect your edited page in Production?",
        "¿Listo para inspeccionar tu página editada?"
      ),
      body: localizedText(
        "tpl_ca_bo",
        "Click Preview in the top bar to build this saved IndexedDB document with buildDocument() and render via <Easyblocks />.",
        "Pulsa Preview arriba para compilar el documento con buildDocument() y renderizarlo con <Easyblocks />."
      ),
      buttonLabel: localizedText(
        "tpl_ca_bt",
        "Open /preview",
        "Abrir /preview"
      ),
    },
  },
  {
    id: "tpl_divider",
    label: "Blueprint Divider",
    category: "Conversion & Utility",
    description: "Lightweight architectural separator with optional label.",
    thumbnail: THUMBNAILS.divider,
    entry: {
      _id: "tpl_div_entry",
      _component: "DividerSpacer",
      lineStyle: "dashed",
      backgroundColor: colorToken("alabaster", "#f8f7f4"),
      padding: spaceToken("16", "16px"),
      label: localizedText("tpl_div_l", "SECTION BREAK", "SEPARADOR"),
    },
  },
  {
    id: "tpl_footer",
    label: "Site Footer",
    category: "Layout & Navigation",
    description:
      "Full-width footer with brand tagline, links, and license note.",
    thumbnail: THUMBNAILS.footer,
    entry: {
      _id: "tpl_footer_entry",
      _component: "FooterSection",
      backgroundColor: colorToken("obsidian", "#111318"),
      padding: spaceToken("48", "48px"),
      brand: localizedText(
        "tpl_ft_b",
        "LOLOLabs Easyblocks SDK",
        "LOLOLabs Easyblocks SDK"
      ),
      tagline: localizedText(
        "tpl_ft_t",
        "Three modular npm packages for fast, extensible React 19 page builders.",
        "Tres paquetes npm modulares para editores rápidos en React 19."
      ),
      link1: localizedText(
        "tpl_ft_1",
        "@lololabs/easyblocks-core",
        "@lololabs/easyblocks-core"
      ),
      link2: localizedText(
        "tpl_ft_2",
        "@lololabs/easyblocks-canvas",
        "@lololabs/easyblocks-canvas"
      ),
      link3: localizedText(
        "tpl_ft_3",
        "@lololabs/easyblocks-editor",
        "@lololabs/easyblocks-editor"
      ),
      copyright: localizedText(
        "tpl_ft_c",
        "AGPL-3.0-only · Built by LOLOLabs on top of swellstores/easyblocks",
        "AGPL-3.0-only · Construido por LOLOLabs"
      ),
    },
  },
];

const CHILD_BLOCK_TEMPLATES: Template[] = [
  {
    id: "tpl_child_feature_card",
    label: "Feature Card",
    thumbnail: THUMBNAILS.featureCard,
    thumbnailLabel: "Feature Card",
    entry: {
      _id: "tpl_child_fc",
      _component: "FeatureCard",
      icon: "sparkles",
      highlight: false,
      borderRadius: 8,
      badge: localizedText("tpl_cfc_b", "NEW", "NUEVO"),
      title: localizedText("tpl_cfc_t", "New Capability", "Nueva capacidad"),
      body: localizedText(
        "tpl_cfc_bo",
        "Edit title, badge, icon, or highlight border in the right Studio inspector.",
        "Edita título, icono y borde en el inspector derecho."
      ),
    },
  },
  {
    id: "tpl_child_pricing_tier",
    label: "Pricing Tier Card",
    thumbnail: THUMBNAILS.pricingCard,
    thumbnailLabel: "Pricing Tier",
    entry: {
      _id: "tpl_child_pt",
      _component: "PricingTierCard",
      featured: false,
      name: localizedText(
        "tpl_cpt_n",
        "Enterprise Adapter",
        "Adaptador Enterprise"
      ),
      price: localizedText("tpl_cpt_p", "Custom", "Custom"),
      period: localizedText("tpl_cpt_pe", "self-hosted", "autoalojado"),
      summary: localizedText(
        "tpl_cpt_s",
        "Connect Postgres, S3, or any REST CMS via the Backend contract.",
        "Conecta Postgres, S3 o tu CMS."
      ),
      feature1: localizedText(
        "tpl_cpt_f1",
        "SSR buildDocument() support",
        "Soporte buildDocument() SSR"
      ),
      feature2: localizedText(
        "tpl_cpt_f2",
        "Custom widgets & tokens",
        "Widgets y tokens propios"
      ),
      feature3: localizedText(
        "tpl_cpt_f3",
        "Multi-locale fallbacks",
        "Multi-idioma automático"
      ),
      ctaLabel: localizedText(
        "tpl_cpt_c",
        "Configure Backend",
        "Configurar backend"
      ),
    },
  },
  {
    id: "tpl_child_faq_item",
    label: "FAQ Item",
    thumbnail: THUMBNAILS.faqItem,
    thumbnailLabel: "FAQ Row",
    entry: {
      _id: "tpl_child_fq",
      _component: "FaqItem",
      question: localizedText(
        "tpl_cfq_q",
        "How does LOLOLabs SDK support React 19 safely?",
        "¿Cómo soporta React 19 de forma segura?"
      ),
      answer: localizedText(
        "tpl_cfq_a",
        "All peerDependencies allow React 16.8–19, @easyblocks/design-system is bundled inside editor, and ReactDOM.unstable_batchedUpdates is guarded.",
        "Las dependencias permiten React 16.8–19 y los APIs heredados están protegidos."
      ),
    },
  },
];

export const SHOWCASE_TEMPLATES: Template[] = [
  ...PALETTE_CATALOG.map((item) => ({
    id: item.id,
    label: item.label,
    thumbnail: item.thumbnail,
    thumbnailLabel: item.label,
    entry: item.entry,
  })),
  ...CHILD_BLOCK_TEMPLATES,
];

function cloneTemplateEntry(
  id: string,
  idSuffix: string
): NoCodeComponentEntry {
  const item = PALETTE_CATALOG.find((entry) => entry.id === id);
  if (!item) {
    throw new Error(`Missing palette item ${id}`);
  }
  const cloned = deepClone(item.entry) as NoCodeComponentEntry;
  cloned._id = `${cloned._id}_${idSuffix}`;
  if (Array.isArray(cloned.cards)) {
    cloned.cards = cloned.cards.map((c: NoCodeComponentEntry, idx: number) => ({
      ...c,
      _id: `${c._id}_${idSuffix}_${idx}`,
    }));
  }
  if (Array.isArray(cloned.tiers)) {
    cloned.tiers = cloned.tiers.map((t: NoCodeComponentEntry, idx: number) => ({
      ...t,
      _id: `${t._id}_${idSuffix}_${idx}`,
    }));
  }
  if (Array.isArray(cloned.items)) {
    cloned.items = cloned.items.map((f: NoCodeComponentEntry, idx: number) => ({
      ...f,
      _id: `${f._id}_${idSuffix}_${idx}`,
    }));
  }
  return cloned;
}

export function clonePaletteEntryFresh(
  entry: NoCodeComponentEntry
): NoCodeComponentEntry {
  const copy = deepClone(entry) as NoCodeComponentEntry;
  copy._id = uniqueId();
  return copy;
}

export interface ShowcasePageSpec {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  createDocument: (version?: number) => Document;
}

export const SHOWCASE_PAGES: ShowcasePageSpec[] = [
  {
    id: "home",
    title: "Home",
    subtitle: "Full multi-block landing composition",
    slug: "/",
    createDocument: (version = 1) => ({
      id: "home",
      version,
      entry: {
        _id: "home_root",
        _component: "PageRoot",
        backgroundColor: colorToken("alabaster", "#f8f7f4"),
        sections: [
          cloneTemplateEntry("tpl_navbar", "home"),
          {
            _id: "home_hero_1",
            _component: "HeroBanner",
            align: "left",
            contentPosition: "center-left",
            minHeight: 420,
            showSecondaryCta: true,
            headlineFont: { tokenId: "display" },
            backgroundColor: colorToken("obsidian", "#111318"),
            padding: spaceToken("80", "80px"),
            eyebrow: localizedText(
              "home_hero_eyebrow",
              "LOLOLABS EASYBLOCKS SDK · V1.0.0",
              "LOLOLABS EASYBLOCKS SDK · V1.0.0"
            ),
            headline: localizedText(
              "home_hero_headline",
              "Visual page building rebuilt for React 19 speed.",
              "Construcción visual reconstruida para la velocidad de React 19."
            ),
            subheadline: localizedText(
              "home_hero_sub",
              "Drag sections from the left library, reorder cards inside the Feature Grid, double-click Rich Text inline, and switch pages with zero iframe reloads.",
              "Arrastra secciones desde el panel izquierdo, reordena tarjetas, haz doble clic en texto enriquecido y cambia páginas sin recargar."
            ),
            ctaLabel: localizedText(
              "home_hero_cta",
              "Drag From Left Palette",
              "Arrastra desde la izquierda"
            ),
            secondaryLabel: localizedText(
              "home_hero_sec",
              "Reorder Cards Below",
              "Reordena tarjetas abajo"
            ),
          },
          cloneTemplateEntry("tpl_metrics_strip", "home"),
          cloneTemplateEntry("tpl_feature_grid", "home"),
          cloneTemplateEntry("tpl_split_feature", "home"),
          cloneTemplateEntry("tpl_rich_content", "home"),
          cloneTemplateEntry("tpl_callout", "home"),
          cloneTemplateEntry("tpl_footer", "home"),
        ],
      },
    }),
  },
  {
    id: "pricing",
    title: "Pricing",
    subtitle: "Nested PricingTierCard + FAQ composition",
    slug: "/pricing",
    createDocument: (version = 1) => ({
      id: "pricing",
      version,
      entry: {
        _id: "pricing_root",
        _component: "PageRoot",
        backgroundColor: colorToken("alabaster", "#f8f7f4"),
        sections: [
          cloneTemplateEntry("tpl_navbar", "pricing"),
          {
            _id: "pricing_hero_1",
            _component: "HeroBanner",
            align: "center",
            contentPosition: "center-center",
            minHeight: 380,
            showSecondaryCta: false,
            headlineFont: { tokenId: "display" },
            backgroundColor: colorToken("slate", "#1e293b"),
            padding: spaceToken("64", "64px"),
            eyebrow: localizedText(
              "pricing_eye",
              "OPEN-SOURCE SDK · AGPL-3.0-ONLY",
              "SDK DE CÓDIGO ABIERTO · AGPL-3.0-ONLY"
            ),
            headline: localizedText(
              "pricing_head",
              "Three modular packages. Zero vendor lock-in.",
              "Tres paquetes modulares. Sin ataduras."
            ),
            subheadline: localizedText(
              "pricing_sub",
              "Notice Iframe loads stays at 1 when switching between Home and Pricing—drag any tier card below horizontally.",
              "Observa que Iframe loads permanece en 1 al cambiar de página—arrastra las tarjetas horizontalmente."
            ),
            ctaLabel: localizedText(
              "pricing_cta",
              "Drag Pricing Tiers Below",
              "Arrastrar planes abajo"
            ),
          },
          cloneTemplateEntry("tpl_pricing_section", "pricing"),
          cloneTemplateEntry("tpl_faq_accordion", "pricing"),
          cloneTemplateEntry("tpl_footer", "pricing"),
        ],
      },
    }),
  },
  {
    id: "changelog",
    title: "Changelog",
    subtitle: "Release story & customer proof",
    slug: "/changelog",
    createDocument: (version = 1) => ({
      id: "changelog",
      version,
      entry: {
        _id: "changelog_root",
        _component: "PageRoot",
        backgroundColor: colorToken("alabaster", "#f8f7f4"),
        sections: [
          cloneTemplateEntry("tpl_navbar", "changelog"),
          {
            _id: "changelog_hero_1",
            _component: "HeroBanner",
            align: "left",
            contentPosition: "center-left",
            minHeight: 380,
            showSecondaryCta: false,
            headlineFont: { tokenId: "display" },
            backgroundColor: colorToken("sage", "#e6efe8"),
            padding: spaceToken("64", "64px"),
            eyebrow: localizedText(
              "cl_eye",
              "RELEASE NOTES · V1.0.0",
              "NOTAS DE VERSIÓN · V1.0.0"
            ),
            headline: localizedText(
              "cl_head",
              "From Swell Easyblocks to LOLOLabs SDK v1.0.0",
              "De Swell Easyblocks a LOLOLabs SDK v1.0.0"
            ),
            subheadline: localizedText(
              "cl_sub",
              "Includes non-terminal flushSave(), React Strict Mode iframe guard, standalone 29.7 KB canvas, and Studio UI theme.",
              "Incluye flushSave() no terminal, protección React Strict Mode, lienzo de 29.7 KB y tema Studio."
            ),
            ctaLabel: localizedText("cl_cta", "Inspect Output", "Inspeccionar"),
          },
          cloneTemplateEntry("tpl_testimonial", "changelog"),
          cloneTemplateEntry("tpl_divider", "changelog"),
          cloneTemplateEntry("tpl_rich_content", "changelog"),
          cloneTemplateEntry("tpl_footer", "changelog"),
        ],
      },
    }),
  },
];
