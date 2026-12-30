import { facebookIcon } from '../../../../bpl-tools/Admin/utils/icons';

const slug = 'document-emberdder';
const webSlug = 'document-embedder';

export const gutenbergTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <rect x='3' y='3' width='7' height='7' rx='1' />
        <rect x='14' y='3' width='7' height='7' rx='1' />
        <rect x='3' y='14' width='7' height='7' rx='1' />
        <rect x='14' y='14' width='7' height='7' rx='1' />
    </svg>
);

export const shortcodeTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <polyline points='16 18 22 12 16 6' />
        <polyline points='8 6 2 12 8 18' />
    </svg>
);

export const quickEmbedTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <path d='M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71' />
        <path d='M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71' />
    </svg>
);

export const dashboardInfo = (info) => {
  const { version, adminUrl = '', pluginUrl = '' } = info;

  return {
    name: 'Document Embedder',
    description: `Document Embedder -  Embed PDFs, Word, Excel, PowerPoint, and other files in WordPress using Google Drive viewer, with support for local and cloud sources.The new Document Library helps you organize, search, and display documents in customizable layouts using shortcode or Gutenberg blocks.`,
    slug,
    version,
    adminUrl,
    displayOurPlugins: true,
    media: {
      logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`,
      banner: `https://ps.w.org/${slug}/assets/banner-772x250.png`,
      // Overview banner on Welcome — the first screen after install. Shipped with the
      // plugin so it always loads, and drawn to the 3:2 slot the dashboard reserves.
      thumbnail: pluginUrl
        ? `${pluginUrl}assets/img/overview.svg`
        : `https://bplugins.com/wp-content/themes/b-technologies/assets/images/products/${webSlug}.png`,
      // Shipped with the plugin: the remote product shot for this slug does not exist,
      // which left the Pro block on Welcome and Demos with a broken image.
      proThumbnail: pluginUrl
        ? `${pluginUrl}assets/img/pro-features.svg`
        : `https://bplugins.com/wp-content/themes/b-technologies/assets/images/products/${webSlug}-pro.png`,
      // video: 'https://www.youtube.com/watch?v=milYZrqLJsE',
      // isYoutube: true
    },
    pages: {
      org: `https://wordpress.org/plugins/${slug}/`,
      landing: `https://bplugins.com/products/document-embedder/`,
      docs: `https://bplugins.com/docs/${webSlug}/getting-started/`,
      pricing: `https://bplugins.com/products/${webSlug}/pricing`,
    },
    freemius: {
      product_id: '19862',
      plan_id: '32956',
      public_key: 'pk_f769b99599446975f5e64d7a6ffbc',
    },
    helpItems: [
      {
        title: 'Need any Assistance?',
        description: 'Our Expert Support Team is always ready to help you out promptly.',
        link: 'https://bplugins.com/support',
        linkText: 'Contact Support'
      },
      {
        titleIcon: facebookIcon,
        title: 'Join Our Community',
        description: 'Get tutorials, plugin updates, feature announcements, and support from other WordPress users.',
        link: 'https://facebook.com/groups/1828495198556137',
        linkText: 'Join Now →'
      },
      {
        title: 'Request a Feature',
        description: 'Have an idea that would make this plugin even better? Let us know — we love hearing from you.',
        link: "https://bplugins.com/products/document-emberdder/roadmap-and-ideas/",
        linkText: 'Submit Request →'
      },
      {
        title: 'Loving This Plugin? ⭐',
        description: "We're a small team pouring our heart into this plugin — your honest review keeps us going and helps others discover it. It only takes 30 seconds.",
        link: `https://wordpress.org/support/plugin/${slug}/reviews/#new-post`,
        linkText: 'Leave a Review'
      }
    ],
    changelogs: [
      {
        version: "2.5.4 - 30 December 2026",
        list: [
          "**New:** Drag and drop to rearrange the documents in a Document Library. Use the handle beside each document, or the up and down arrow keys. Visitors see the documents in the same order.",
          "**Security:** Fixed a stored XSS vulnerability in the Document Embed block, where a user with Contributor access could add markup that ran scripts for visitors. All users are encouraged to update.",
          "**Security:** Sizes and colors in the Document Embed and Document Library blocks are now checked before they are added to the page, so they can no longer change the style of the rest of the page.",
          "**Security:** Library settings and live preview fields are now cleaned at the moment they are received. A library save with unreadable data no longer causes an error.",
          "**Security:** Updated the Freemius SDK to 2.13.5, which fixes three security issues, including a stored XSS vulnerability in admin notices on sites that opted in to Freemius.",
          "**Security:** Updated the Codestar settings framework to 2.3.1. Settings and document options are now cleaned as they are received, and saving checks that the user is allowed to change them.",
          "**Security:** Downloads no longer save the visitor's IP address. A one-way hash is saved instead, and only for documents with a download limit. Existing limits keep counting.",
          "**Improve:** The Grid layout of a Document Library now adjusts to the screen. The number of columns you set is for desktop; tablets show up to 2 columns and phones show 1.",
          "**Improve:** Removed unused Pro code from the free viewer. Your documents, sizes and download settings stay the same, and download restrictions saved in blocks keep working. Pro viewer options saved in a block with Document Embedder Pro, such as a lightbox or toolbar colors, stay saved but need Pro to show.",
          "**Improve:** Removed Pro labels from features that are already free: the leads list and its CSV export, the Google viewer fallback, and links from Google Drive, Dropbox and Box. Document libraries have no limit on the number of documents.",
          "**Improve:** Removed the Contact Us menu link, which sent your site address to Freemius when opened. To get help, use Contact Support under Document Embedder > Help & Demos.",
          "**Improve:** Insights now keeps today's figures only, unless you turn on the new \"Keep earlier days for Document Embedder Pro\" setting (off by default). Sites that already recorded earlier days keep them, and the setting starts on.",
          "**Improve:** Styles and scripts that were printed inside pages now load as normal WordPress styles and scripts. Document sizes stay the same. In block themes, an extra gap above a document at the very top of a page is gone.",
          "**Improve:** The plugin's admin screens no longer load Font Awesome from jsDelivr. Icons now come from WordPress. The unused Chosen and flatpickr libraries are removed.",
          "**Improve:** Removed unused demo files of the settings framework from the plugin package.",
          "**Improve:** The hidden Freemius pricing page, which could load Google Analytics, no longer opens. Its old address and all upgrade links go to the Pricing tab under Document Embedder > Help & Demos.",
          "**Improve:** The Pricing and Feature Comparison pages no longer contact bplugins.com when you open them. Plans and prices are now part of the plugin.",
          "**Improve:** Document libraries no longer load fonts from Google Fonts. A library title or description with a Google font now uses a similar standard font, unless your theme provides that font.",
          "**Fix:** Files from Dropbox shared links now show on the page. Before, visitors saw an empty area. Links to a Dropbox folder show an \"Open in Dropbox\" link.",
          "**Fix:** Removed a WordPress warning on the Appearance > Widgets screen, caused by the plugin loading a script meant for the post editor. Posts made with the plugin's first document block keep working.",
          "**Fix:** The names and descriptions of the Document Embed and Document Library blocks can now be translated.",
          "**Update:** Tested with WordPress 7.2.",
          "**Update:** The readme now lists every outside service the plugin can contact, with when it is used and what is sent, and every library it includes, with its license.",
          "**Update:** Rewrote the readme. It now names the right viewer for Office files, lists only the file types that work, and answers more questions, such as use on intranets, printing, and Free compared with Pro."
        ]
      },
      {
        version: "2.5.3 - 2 December 2026",
        list: [
          "**Update:** Feature request link."
        ]
      },
      {
        version: "2.5.2 - 30 November 2026",
        list: [
          "**Update:** Added a limited-time Black Friday offer to the plugin's admin screens. The viewers and libraries did not change."
        ]
      },
      {
        version: "2.5.1 - 8 November 2026",
        list: [
          "**Security:** Fixed a reflected XSS vulnerability in the Flipbook and Slider viewer, where a crafted pdf-source link could run scripts. Document links, downloads and printing now accept only safe web addresses. All users are encouraged to update. Reported by daroo (Patchstack)."
        ]
      },
      {
        version: "2.5.0 - 18 October 2026",
        list: [
          "**New:** 3D Flipbook with realistic 3D, soft curl or flat page turns. Hard cover, page flip sound, auto play and page mode are available in Pro.",
          "**New:** Document Insights tracks views, unique views, downloads, full-screen opens and time on screen, with today's figures free. Pro adds date range reports, top documents and pages, and CSV export.",
          "**New:** Box integration. Embed Box files from a shared link, or connect your Box account (Pro) to browse and embed files from the block.",
          "**New:** AI Agent Access lets AI assistants read your documents, stats, leads and Insights through the WordPress Abilities API and MCP.",
          "**New:** Document Library layouts: Grid and List (Table and Folder in Pro), and you can switch between them at any time.",
          "**New:** Elementor widget for embedding documents and libraries."
        ]
      },
      {
        version: "2.4.1 - 17 October 2026",
        list: [
          "**Security:** Fixed a stored XSS vulnerability by blocking script URLs in document links and library files. All users are encouraged to update."
        ]
      },
      {
        version: "2.4.0 - 7 October 2026",
        list: [
          "**Improvement:** Redesigned the admin experience to be much cleaner and easier to understand."
        ]
      },
      {
        version: "2.3.2 - 24 August 2026",
        list: [
          "**Fix:** Download Limit is now enforced. The per-visitor limit set on a document previously had no effect, so documents could be downloaded without restriction no matter which limit was chosen.",
          "**Fix:** Visitors now get the full number of downloads their limit allows. On documents that already had download history, the download button locked after the very first download.",
          "**Fix:** Refused downloads are no longer recorded, so the download count and the Leads list reflect files that were actually delivered.",
          "**Fix:** A download that the server refuses is no longer served by the browser anyway.",
          "**Security:** Each download link now delivers the file only a couple of times instead of staying reusable for the entire life of the link.",
          "**Security:** Every download link is now unique. Links issued in the same moment were previously identical to one another.",
          "**Security:** Removed an unused lead-capture endpoint that was publicly reachable in the free version."
        ]
      },
      {
        version: "2.3.1 - 22 August 2026",
        list: [
          "**Security:** Strengthened permission checks for document downloads. All users are encouraged to update. Reported by Vaibhav Narkhede.",
          "**Security:** Download links are now time-limited.",
          "**Security:** Additional hardening across file delivery and data export."
        ]
      },
      {
        version: "2.3.0 - 19 August 2026",
        list: [
          "**New:** Complete overhaul of the Access and Security settings module, delivering advanced protection controls with an intuitive interface for all users.",
          "**New:** Interactive Overlays settings introduced to seamlessly place annotations, links, and actionable elements directly on your documents.",
          "**New:** Real-time Live Preview capability integrated into the Classic Editor, allowing instant visualization of document embeds before publishing.",
          "**Update:** Enhanced clarity across all settings by revising and optimizing informative note fields throughout the plugin.",
          "**Update:** Added two new dedicated utility metaboxes to the Classic Editor sidebox for streamlined document configuration.",
          "**Update:** Refreshed the Pro feature list modal to accurately reflect the latest premium capabilities and enhancements.",
          "**Fix:** Integrated a high-performance Custom PDF viewer into the Document Library module, completely resolving intermittent loading failures caused by the default Google Viewer."
        ]
      },
      {
        version: "2.2.1 - 22 July 2026",
        list: [
          "**New:** View PDFs in Full-Screen Mode for a more comfortable reading experience.",
          "**New:** Pages now load only when needed, making large documents open faster.",
          "**New:** Added a backup viewer that automatically works if the Google Viewer is unavailable.",
          "**New:** Open documents in a Lightbox Popup without leaving the current page.",
          "**New:** Lazy Loading support improves page speed by loading documents only when they come into view.",
          "**New:** Enjoy an interactive 3D FlipBook reading experience.",
          "**New:** Added a 2D FlipBook mode for browsers that don't support 3D effects.",
          "**New:** Display documents in a SlideShow-style viewer for easy page navigation.",
          "**New:** Faster document loading with partial page loading, so readers don't have to wait for the entire document to load.",
          "**New:** Refactored the plugin for improved stability, better performance, enhanced security, and a smoother overall experience."
        ]
      },
      {
        version: "2.2.0 - 21 June 2026",
        list: [
          "**New:** Added brand new Custom PDF.js Viewer option, enabling high-performance local rendering for PDF files.",
          "**New:** Fully redesigned responsive document block architecture, engineered with modular layout blocks and premium modern aesthetics.",
          "**Update:** Unified shortcode rendering engine under the block's reactive component system, optimizing memory usage and ensuring 100% style and behavior alignment.",
          "**Update:** Restructured admin dashboard and metadata options into intuitive, clean functional categories for a seamless management experience.",
          "**Improved:** Automated cloud integration workflows with adaptive viewer modes (Default vs Custom PDF) based on document file types and origin.",
          "**Improved:** Cleaned up deprecated PHP functions and decoupled legacy controller layers for cleaner, safer, and faster processing."
        ]
      },
      {
        version: "2.1.2 - 1 June 2026",
        list: [
          "**Improved:** Removed legacy and unused DocumentEmbedder files to optimize codebase and performance.",
          "**Improved:** Regenerated Composer autoloader files to remove obsolete class definitions."
        ]
      },
      {
        version: "2.1.1 - 23 May 2026",
        list: [
          "**Improved:** Refactored the entire plugin codebase for better organization and maintainability.",
          "**Improved:** Removed unused code and optimized plugin structure for cleaner performance.",
          "**Fixed:** Resolved existing bugs and stability issues across the plugin.",
          "**Security:** Enhanced overall security and improved code quality for a safer document embedding experience."
        ]
      },
      {
        version: "2.1.0 - 16 April 2026",
        list: [
          "**New:** Complete download feature suite — email gate (lead capture), per-IP download limits, download tracking counter, access restrictions by login status and user role, and a Leads Dashboard with search, date filters, CSV export, and bulk delete.",
          "**Update:** Filename display moved to the toolbar for the standard viewer.",
          "**Update:** Shortcode generator UI redesigned for easier copy-paste workflow.",
        ],
      },
      {
        version: "2.0.6 - 2 March 2026",
        list: [
          "**Update:** Improved overall user experience with a cleaner, more intuitive interface.",
          "**Update:** Refactored internal codebase for better readability, maintainability, and performance.",
          "**Fix:** Resolved all known UI and functionality issues across the plugin.",
          "**Fix:** Removed unused and legacy code to reduce clutter and improve stability.",
        ],
      },
      {
        version: "2.0.4 - 24 January 2026",
        list: [
          "Fixed Issues - download button and view button styles issue, Vulnerability issue.",
        ],
      },
      {
        version: "2.0.2 - 11 November 2025",
        list: ["Update dashboard and freemius sdk"],
      },
      {
        version: "2.0.0 - 11 September, 2025",
        list: [
          "Add Document Library",
          "Fixed Document Embedder Issues",
          "Move Document Embedder to Freemius",
        ],
      },
      {
        version: "1.8.9 – 14 May, 2025",
        list: [
          "Improved: Security",
          "Fixed: Function _load_textdomain_just_in_time was called incorrectly",
        ],
      },
      {
        version: "1.8.8 – 25 Jan, 2025",
        list: ["Fixed: Redirect to rest_no_route"],
      },
      {
        version: "1.8.7 – 1 July, 2024",
        list: ["Added: Loader until PDF load"],
      },
      {
        version: "1.8.6 – 9 March, 2024",
        list: ["Fixed: Blinking always"],
      },
      {
        version: "1.8.5 – 25 Feb, 2024",
        list: ["Fixed: Deprecated error messages"],
      },
      {
        version: "1.8.3 – 20/11/2022",
        list: ["Add ‘Help’ page", "Remove ‘Developer’ and ‘How to use’ page"],
      },
      {
        version: "1.8.3 – 02/11/2022",
        list: ["Remove metabox"],
      },
      {
        version: "1.8.2",
        list: ["Generated pot file"],
      },
      {
        version: "1.8.1",
        list: [
          "Solved Document load issue (Document will always load)",
          "Option to disable download button",
        ],
      },
      {
        version: "1.7.1",
        list: ["Fixed security issue"],
      },
      {
        version: "1.4",
        list: [
          "Fix Ooops… You forgot to Select a document Warning",
          "Fixed Block Editor issue",
        ],
      },
      {
        version: "1.3",
        list: ["Fix Js issue and make compatible with WordPress 5.5"],
      },
      {
        version: "1.2",
        list: ["Gutenberg Block Support"],
      },
      {
        version: "1.1",
        list: ["Fix Position issue", "Improved Performance"],
      },
      {
        version: "1.0",
        list: ["Initial Release"],
      },
    ],
    // Kept in step with the Pro teaser card on the document edit screen
    // (BPLDE_Document_Embedder::render_pro_teaser_metabox), so every surface
    // that sells Pro names the same eight things.
    proFeatures: [
      "Insights history, daily chart and CSV export",
      "Flipbook hard cover, sound and auto play",
      "Email-gated downloads",
      "Interactive overlays on any page",
      "Secure delivery for local PDFs",
      "Access limited by user role",
      "Browse your Google Drive, Dropbox and Box accounts",
      "Toolbar themes, starting zoom and lightbox"
    ],
    startButton: {
      label: 'Start Now',
      url: `${adminUrl}post-new.php?post_type=ppt_viewer`,
    }
  }
}

export const demoInfo = {
  allInOneLabel: 'See All Demos',
  allInOneLink: "https://documentembedder.com/demo/document-embedder-all-demos/",
  demos: [
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='3' y='3' width='14' height='18' rx='2' fill='#E33' /><path d='M17 3v6h4' fill='#E33' /><text x='6.5' y='15.2' fontSize='6.5' fontFamily='Arial, Helvetica, sans-serif' fill='#fff' fontWeight='700'>PDF</text></svg>,
      title: "PDF Document (Embed Any PDF File)",
      description:
        "Display PDF reports, brochures, menus, or manuals directly inside your website using a smooth built in viewer.",
      type: "iframe",
      url: "https://documentembedder.com/demo/321/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='2' y='4' width='20' height='16' rx='2' fill='#2B66C9' /><text x='5' y='15.5' fontSize='6.5' fontFamily='Arial, Helvetica, sans-serif' fill='#fff' fontWeight='700'>W</text></svg>,
      title: "Word Document (.doc, .docx, .docm, .dotx, .dotm)",
      description:
        "Embed resumes, contracts, proposals, or templates seamlessly without forcing users to download the file.",
      type: "iframe",
      url: "https://documentembedder.com/demo/word-document/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='3' y='3' width='18' height='18' rx='2' fill='#1D9A3A' /><path d='M6 7h12v2H6z' fill='rgba(255,255,255,0.9)' /><text x='7' y='17' fontSize='6.5' fontFamily='Arial, Helvetica, sans-serif' fill='#fff' fontWeight='700'>X</text></svg>,
      title: "Excel Sheets (.xls, .xlsx)",
      description:
        "Show interactive data tables, pricing charts, or schedules directly from Excel spreadsheets.",
      type: "iframe",
      url: "https://documentembedder.com/demo/exel-sheets/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='3' y='4' width='18' height='14' rx='2' fill='#E07024' /><rect x='5' y='6' width='10' height='3' rx='1' fill='rgba(255,255,255,0.95)' /><rect x='5' y='11' width='14' height='5' rx='1' fill='rgba(255,255,255,0.95)' /></svg>,
      title: "PowerPoint / Presentations (.ppt / .pptx)",
      description:
        "Embed engaging presentations, lectures, and pitch decks beautifully in your pages or posts.",
      type: "iframe",
      url: "https://documentembedder.com/demo/powerpoint-document/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='2' y='3' width='20' height='18' rx='2' fill='#8C8C8C' /><circle cx='8.5' cy='9.5' r='2.2' fill='#fff' /><path d='M4 17l5-6 6 8H4z' fill='#fff' /></svg>,
      title: "Images & Media",
      description:
        "Embed JPG, PNG, SVG, or video files for quick visual previews inside your posts or landing pages.",
      type: "iframe",
      url: "https://documentembedder.com/demo/images-media-document/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><path d='M5 12c0-2.8 2.2-5 5-5 .6 0 1.2.1 1.8.3C12.8 6 13.9 5 15.2 5 17.7 5 19.8 7.1 19.8 9.6 19.8 10 19.8 10.4 19.7 10.8 21.1 11.3 22 12.7 22 14.4 22 16.8 19.8 19 17.4 19H6.5C4.1 19 2 16.8 2 14.4 2 12.1 3.6 10.2 5.9 9.9 5.4 9.4 5 8.7 5 8z' fill='#4B9AE2' /></svg>,
      title: "Embed Document From Google Drive & Dropbox",
      description:
        "Easily embed files directly from Google Drive or Dropbox without manually uploading them to your site.",
      type: "iframe",
      url: "https://documentembedder.com/demo/embed-document-from-google-drive/",
    },
    {
      icon: <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24' aria-hidden='true'><rect x='2' y='4' width='20' height='16' rx='2' fill='#2B66C9' /><text x='5' y='15.5' fontSize='6.5' fontFamily='Arial, Helvetica, sans-serif' fill='#fff' fontWeight='700'>W</text></svg>,
      title: "Document Library",
      description:
        "Showcase multiple documents in a single place like a library.",
      type: "iframe",
      url: "https://documentembedder.com/demo/document-library/",
    }
  ]
}

// Plan data for the Pricing and Feature Comparison pages, bundled so they request nothing.
// Copied from https://api.bplugins.com/wp-json/bpl/v1/products/19862 on 30 December 2026: update it when prices or plans change.
// The Pro list differs from the API on purpose: it must not name features that are free (Drive and Dropbox links, CSV export).
export const productInfo = {
  id: 19862,
  plans: [
    {
      id: 32955,
      name: "free",
      title: "Free",
      features: [
        { title: "Responsive Viewer (Adjust Size)" },
        { title: "Display Filename" },
        { title: "Download Button" },
        { title: "Gutenberg Block Support" },
        { title: "Powered by Google Drive Viewer" },
      ]
    },
    {
      id: 32956,
      name: "pro",
      title: "Pro",
      pricing: [
        { licenses: 1, monthly: 4.99, annual: 47, lifetime: 119 },
        { licenses: 3, monthly: 8.99, annual: 83.88, lifetime: 199 },
        { licenses: null, monthly: 29, annual: 299, lifetime: 399 },
      ],
      features: [
        { title: "Responsive Viewer (Adjust Size)" },
        { title: "Display Filename" },
        { title: "Download Button" },
        { title: "Gutenberg Block Support" },
        { title: "Powered by Google Drive Viewer" },
        { title: "Collect visitor email before the download" },
        { title: "Hide documents from the public visitors" },
        { title: "Add notes, highlight and links to any page" },
        { title: "Hide the real file link from your users" },
        { title: "Open your documents in a popup lightbox" },
        { title: "Browse your Google Drive, Dropbox and Box accounts" },
        { title: "Customize toolbar: dark, light, own colors" },
        { title: "Clean reader mode with no distractions" },
        { title: "Priority support from the developers" },
      ]
    },
  ]
}

export const pricingInfo = {
  logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`, // Optional
  pluginId: 19862,
  planId: 32956,
  licenses: [
    1,
    3,
    null
  ],
  button: {
    label: 'Buy Now ➜'
  },
  featured: {
    selected: 3, // choose from licenses item
  }
}

export const welcomeInfo = (adminUrl) => ({
  keywords: ['PDF Embedder', 'Excel Viewer', 'Word Embedder', 'Gutenberg Block', 'Shortcode', 'Document Library'],
  keywordsLabel: 'Features',
  gettingStarted: {
    tabs: [
      {
        key: 'gutenberg',
        label: 'Gutenberg',
        icon: gutenbergTabIcon,
        steps: [
          {
            num: 1,
            title: 'Insert the Block',
            body: 'Click <strong>+</strong> in the Gutenberg editor and search for <strong>Document Embed</strong>.',
            link: { url: `${adminUrl}post-new.php`, label: 'Open Editor' }
          },
          {
            num: 2,
            title: 'Select File',
            body: 'Choose an existing document from your Media Library or upload a new one inside the block.'
          },
          {
            num: 3,
            title: 'Publish & Preview',
            body: 'Configure options, viewer modes, download settings, and dimensions in the block sidebar, then hit <strong>Publish</strong>.'
          }
        ]
      },
      {
        key: 'shortcode',
        label: 'Shortcode',
        icon: shortcodeTabIcon,
        steps: [
          {
            num: 1,
            title: 'Create Document',
            body: 'Go to <strong>Document Embedder › Add New</strong> to create a new Document post.',
            link: { url: `${adminUrl}post-new.php?post_type=ppt_viewer`, label: 'Add New' }
          },
          {
            num: 2,
            title: 'Upload & Save',
            body: 'Upload your file, select viewer type (Default, Custom PDF, Google Drive etc.), configure options, and click <strong>Publish</strong>.'
          },
          {
            num: 3,
            title: 'Copy Shortcode',
            body: 'Copy the generated shortcode like <code>[doc id="POST_ID"]</code> from the list or metabox sidebar.'
          },
          {
            num: 4,
            title: 'Paste Anywhere',
            body: 'Paste the copied shortcode into any page, post, widget, or layout.'
          }
        ]
      },
      {
        key: 'library',
        label: 'Document Library',
        icon: quickEmbedTabIcon,
        steps: [
          {
            num: 1,
            title: 'Create Library',
            body: 'Go to <strong>Document Embedder › Add New Library</strong> to create a new document library collection.',
            link: { url: `${adminUrl}post-new.php?post_type=document_library`, label: 'Add Library' }
          },
          {
            num: 2,
            title: 'Add Documents',
            body: 'Add the desired documents to your library, configure column layouts, filter panels, and search tools, and click <strong>Publish</strong>.'
          },
          {
            num: 3,
            title: 'Deploy Library',
            body: 'Copy the library shortcode like <code>[document_library id="POST_ID"]</code> and paste it into any page.'
          }
        ]
      }
    ]
  }
});
