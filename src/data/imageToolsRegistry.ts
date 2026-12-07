/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ImageToolRoute =
  | '/compress-image'
  | '/upscale-image'
  | '/remove-background'
  | '/meme-generator'
  | '/photo-editor'
  | '/resize-image'
  | '/crop-image'
  | '/rotate-image'
  | '/convert-to-jpg'
  | '/convert-from-jpg'
  | '/html-to-image'
  | '/watermark-image'
  | '/blur-face';

export type ImageToolCategoryId = 'OPTIMIZE' | 'CREATE' | 'MODIFY' | 'CONVERT' | 'SECURITY';

export type ImageToolIconKey =
  | 'minimize'
  | 'maximize'
  | 'eraser'
  | 'smile'
  | 'sliders'
  | 'scaling'
  | 'crop'
  | 'rotate'
  | 'file-image'
  | 'images'
  | 'code'
  | 'stamp'
  | 'eye-off';

export interface ImageToolFaqItem {
  question: string;
  answer: string;
}

export interface ImageToolDefinition {
  route: ImageToolRoute;
  category: ImageToolCategoryId;
  navLabel: string;
  shortDesc: string;
  iconKey: ImageToolIconKey;
  title: string;
  description: string;
  h1: string;
  subtitle: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  primaryActionLabel: string;
  examples: Array<{
    label: string;
    codeSample: string;
    useCase: string;
  }>;
  faqs: ImageToolFaqItem[];
}

export interface ImageToolCategoryColumn {
  category: ImageToolCategoryId;
  items: ImageToolDefinition[];
}

export const IMAGE_TOOLS_DEFINITIONS: ImageToolDefinition[] = [
  // OPTIMIZE
  {
    route: '/compress-image',
    category: 'OPTIMIZE',
    navLabel: 'Compress IMAGE',
    shortDesc: 'Shrink JPG, PNG & WEBP size locally',
    iconKey: 'minimize',
    title: 'Compress Image Online Free — Batch JPG, PNG & WEBP Compressor | LegalBates',
    description:
      'Compress JPG, PNG, and WEBP images in your browser with a live quality slider, max-dimension cap, and real-time file size reduction percentage. 100% local processing.',
    h1: 'Compress Images Online Without Uploading',
    subtitle:
      'Batch shrink JPG, PNG, and WEBP photos locally with live quality controls, optional max-dimension scaling, and instant savings preview.',
    primaryKeyword: 'compress image online free',
    secondaryKeywords: ['batch image compressor browser', 'reduce jpg png webp file size', 'offline photo compressor'],
    primaryActionLabel: 'Compress & Download Images',
    examples: [
      {
        label: 'Web-Ready JPEG Compression',
        codeSample: 'Quality: 78% • Max Width: 1920px • ~65% smaller',
        useCase: 'Ideal for blog graphics, e-filing attachments, and email portfolios.',
      },
      {
        label: 'Modern WEBP Conversion',
        codeSample: 'Output: WEBP • Quality: 80% • ~75% smaller',
        useCase: 'Dramatically reduces payload size while preserving crisp photographic detail.',
      },
    ],
    faqs: [
      {
        question: 'Are my photos uploaded to a server during image compression?',
        answer:
          'No. All compression runs 100% locally in your browser via HTML5 Canvas. Your images never leave your device.',
      },
      {
        question: 'Can I compress multiple images at once?',
        answer:
          'Yes. Drop multiple JPG, PNG, WEBP, GIF, BMP, or SVG files to compress them in a single batch and download all results automatically in a single ZIP archive.',
      },
    ],
  },
  {
    route: '/upscale-image',
    category: 'OPTIMIZE',
    navLabel: 'Upscale',
    shortDesc: 'Enlarge 2x or 4x with clarity sharpening',
    iconKey: 'maximize',
    title: 'Upscale Image Online Free (2x & 4x) — Client-Side Image Enlarger | LegalBates',
    description:
      'Enlarge low-resolution photos 2x or 4x directly in your browser using high-quality bicubic smoothing, adjustable unsharp mask clarity sharpening, and a split before/after comparison.',
    h1: 'Upscale Images 2x & 4x Locally in Your Browser',
    subtitle:
      'Enlarge photos with high-quality smoothing, adjustable unsharp-mask clarity sharpening, and an interactive before/after split preview.',
    primaryKeyword: 'upscale image online free',
    secondaryKeywords: ['enlarge photo 2x 4x browser', 'image upscaler sharpen clarity', 'offline photo enlarger'],
    primaryActionLabel: 'Upscale & Download Image',
    examples: [
      {
        label: '2x Crisp Enhancement',
        codeSample: 'Scale: 2x • Smoothing: High • Clarity: 35%',
        useCase: 'Doubles width and height for sharp presentations and high-DPI web displays.',
      },
      {
        label: '4x Print-Ready Enlargement',
        codeSample: 'Scale: 4x • Unsharp Mask: 50%',
        useCase: 'Quadruples pixel dimensions with edge-preserving unsharp convolution sharpening.',
      },
    ],
    faqs: [
      {
        question: 'How does the browser image upscaler sharpen enlarged photos?',
        answer:
          'It renders the target image at 2x or 4x dimensions using high-quality Canvas interpolation and applies a real-time unsharp mask convolution kernel to restore crisp edges.',
      },
      {
        question: 'Can I compare the original and upscaled result before downloading?',
        answer:
          'Yes. Drag the interactive before/after divider handle across the live preview canvas to inspect clarity and edge detail before exporting.',
      },
    ],
  },
  {
    route: '/remove-background',
    category: 'OPTIMIZE',
    navLabel: 'Remove background',
    shortDesc: 'Magic Wand & manual brush cutout to PNG',
    iconKey: 'eraser',
    title: 'Remove Background from Image Free — Browser Cutout & Magic Wand | LegalBates',
    description:
      'Remove image backgrounds 100% locally using Smart Color Magic Wand with tolerance and edge feathering, plus a manual Precision Erase & Restore brush. Export transparent PNGs.',
    h1: 'Remove Image Backgrounds Locally to Transparent PNG',
    subtitle:
      'Isolate subjects using Smart Color Magic Wand with edge feathering and a manual Precision Erase/Restore brush on a live checkerboard preview.',
    primaryKeyword: 'remove background from image free',
    secondaryKeywords: ['transparent png maker browser', 'magic wand background remover', 'offline background eraser'],
    primaryActionLabel: 'Download Transparent PNG',
    examples: [
      {
        label: 'Smart Color / Magic Wand',
        codeSample: 'Click Backdrop • Tolerance: 32 • Feather: 8px',
        useCase: 'Instantly removes solid white, green-screen, or studio backdrops.',
      },
      {
        label: 'Precision Erase & Restore Brush',
        codeSample: 'Brush: 24px • Mode: Erase / Restore',
        useCase: 'Refine hairlines, product edges, or logos over a live checkerboard canvas.',
      },
    ],
    faqs: [
      {
        question: 'What output format preserves the transparent background?',
        answer:
          'The Remove Background tool always exports lossless 32-bit RGBA PNG files so your transparent backdrop stays clean in presentations, websites, and design tools.',
      },
      {
        question: 'Can I undo or restore areas I accidentally erased?',
        answer:
          'Yes. Switch to the Restore Brush to paint back original pixels anywhere on the image, or use the Undo button to step backward.',
      },
    ],
  },

  // CREATE
  {
    route: '/meme-generator',
    category: 'CREATE',
    navLabel: 'Meme generator',
    shortDesc: 'Custom captions, draggable text & Impact font',
    iconKey: 'smile',
    title: 'Free Meme Generator Online — Zero-Upload Custom Meme Maker | LegalBates',
    description:
      'Create memes directly in your browser with Top Text, Bottom Text, draggable custom text boxes, Impact/Inter/Arial fonts, outline stroke controls, and optional white caption bars.',
    h1: 'Create Custom Memes Locally in Your Browser',
    subtitle:
      'Upload any image or start with a blank canvas, customize Top/Bottom captions or draggable text boxes, and export crisp PNG or JPG memes with zero watermarks.',
    primaryKeyword: 'free meme generator online',
    secondaryKeywords: ['make meme without watermark', 'impact font meme maker browser', 'caption bar meme editor'],
    primaryActionLabel: 'Download Meme Image',
    examples: [
      {
        label: 'Classic Impact Outline Meme',
        codeSample: 'Font: Impact • White Fill • 5px Black Stroke',
        useCase: 'Instant classic top-and-bottom uppercase meme styling with crisp legibility.',
      },
      {
        label: 'Modern White Caption Bar',
        codeSample: 'Header Bar: White • Dark Bold Inter Caption',
        useCase: 'Adds a clean social-style white caption banner above or below the photo.',
      },
    ],
    faqs: [
      {
        question: 'Does the meme generator add any site watermark?',
        answer:
          'Never. Every exported meme is 100% watermark-free and generated completely inside your browser.',
      },
      {
        question: 'Can I move text boxes anywhere on the image?',
        answer:
          'Yes. Add unlimited custom text boxes and drag them directly on the live canvas to position labels anywhere you like.',
      },
    ],
  },
  {
    route: '/photo-editor',
    category: 'CREATE',
    navLabel: 'Photo editor',
    shortDesc: 'Filters, adjustments, draw, text & shapes',
    iconKey: 'sliders',
    title: 'Free Online Photo Editor — Filters, Brush, Text & Shapes Locally | LegalBates',
    description:
      'Edit photos in your browser with Brightness, Contrast, Saturation, Exposure, Blur, Grayscale, Sepia, one-click filter presets, freehand drawing, text/shape overlays, and Undo/Redo.',
    h1: 'Browser Photo Editor — Filters, Draw, Text & Shapes',
    subtitle:
      'Fine-tune lighting and color, apply one-click filter presets, annotate with freehand brush, text, and shapes, and step through full Undo/Redo history locally.',
    primaryKeyword: 'free online photo editor browser',
    secondaryKeywords: ['client side photo filters editor', 'draw and annotate photos online', 'offline image editor'],
    primaryActionLabel: 'Export Edited Photo',
    examples: [
      {
        label: 'Tone & Color Adjustments',
        codeSample: 'Brightness • Contrast • Saturation • Exposure',
        useCase: 'Real-time non-destructive sliders with instant canvas preview.',
      },
      {
        label: 'Annotations & Overlays',
        codeSample: 'Freehand Brush • Text • Rectangles • Circles • Arrows',
        useCase: 'Highlight details on screenshots, exhibits, or social graphics with Undo/Redo.',
      },
    ],
    faqs: [
      {
        question: 'Does the photo editor support Undo and Redo?',
        answer:
          'Yes. Every filter adjustment, brush stroke, text label, and shape overlay is recorded in a local Undo/Redo history stack so you can experiment freely.',
      },
      {
        question: 'Are original images modified or sent online?',
        answer:
          'No. Your original file stays untouched on your computer, and all editing runs locally in browser memory.',
      },
    ],
  },

  // MODIFY
  {
    route: '/resize-image',
    category: 'MODIFY',
    navLabel: 'Resize IMAGE',
    shortDesc: 'Pixels, percentage, presets & target KB',
    iconKey: 'scaling',
    title: 'Resize Image Online Free — Exact Pixels, Percentage & Target KB | LegalBates',
    description:
      'Resize JPG, PNG, and WEBP images by exact pixel width and height with aspect ratio lock, percentage presets, social/passport templates, and an optional target KB size optimizer.',
    h1: 'Resize Images by Pixels, Percentage, or Presets Locally',
    subtitle:
      'Batch resize images with aspect ratio lock, 25%–200% quick scale buttons, social/web/passport presets, and optional target KB file size optimization.',
    primaryKeyword: 'resize image online free',
    secondaryKeywords: ['change image pixel dimensions', 'resize photo to kb online', 'batch photo resizer browser'],
    primaryActionLabel: 'Resize & Download Images',
    examples: [
      {
        label: 'Exact Pixel Dimensions',
        codeSample: '1200 × 800 px • Aspect Ratio Locked',
        useCase: 'Prevents stretching when fitting images into portal or layout constraints.',
      },
      {
        label: 'Target KB Optimizer',
        codeSample: 'Max Size: 200 KB • Auto Quality Search',
        useCase: 'Automatically tunes compression quality to stay strictly under portal KB limits.',
      },
    ],
    faqs: [
      {
        question: 'How does the target KB optimizer work?',
        answer:
          'When enabled, the browser runs a fast binary search across JPEG/WEBP encoding quality levels so your resized image lands cleanly below your chosen KB limit.',
      },
      {
        question: 'Can I batch resize a folder of images to the same width?',
        answer:
          'Yes. Upload multiple photos, set your target dimensions or percentage once, and download all resized outputs in a single ZIP archive.',
      },
    ],
  },
  {
    route: '/crop-image',
    category: 'MODIFY',
    navLabel: 'Crop IMAGE',
    shortDesc: 'Interactive crop box & aspect ratio presets',
    iconKey: 'crop',
    title: 'Crop Image Online Free — Interactive Aspect Ratio Cropper | LegalBates',
    description:
      'Crop JPG, PNG, and WEBP images locally with a draggable, resizable crop frame, rule-of-thirds overlay, and Free, 1:1, 4:3, 16:9, 3:2, and 4:5 aspect ratio presets.',
    h1: 'Crop Images Precisely with Interactive Aspect Ratios',
    subtitle:
      'Drag and resize the crop box directly on your photo with rule-of-thirds composition guides and instant aspect ratio locks.',
    primaryKeyword: 'crop image online free',
    secondaryKeywords: ['interactive photo cropper browser', 'crop image 16:9 1:1 4:5', 'rule of thirds image crop'],
    primaryActionLabel: 'Crop & Download Image',
    examples: [
      {
        label: 'Square Profile & Avatar Crop',
        codeSample: 'Aspect: 1:1 Square • Rule-of-Thirds Grid',
        useCase: 'Perfect for avatars, product thumbnails, and Instagram square posts.',
      },
      {
        label: 'Widescreen Presentation Crop',
        codeSample: 'Aspect: 16:9 • Custom Pixel Coordinates',
        useCase: 'Frames photos cleanly for slide decks, YouTube thumbnails, and hero banners.',
      },
    ],
    faqs: [
      {
        question: 'Can I lock the crop box to a specific aspect ratio?',
        answer:
          'Yes. Choose Free, 1:1 Square, 4:3, 16:9, 3:2, or 4:5 and drag any corner handle to resize while preserving exact proportions.',
      },
      {
        question: 'Does cropping reduce the resolution of the kept area?',
        answer:
          'No. The cropped export extracts the full native resolution pixels from your original image within the selected bounding box.',
      },
    ],
  },
  {
    route: '/rotate-image',
    category: 'MODIFY',
    navLabel: 'Rotate IMAGE',
    shortDesc: '90°/180° rotate, flip & -45° to +45° straighten',
    iconKey: 'rotate',
    title: 'Rotate & Flip Image Online Free — Straighten Photos Locally | LegalBates',
    description:
      'Rotate images 90° left, 90° right, or 180°, flip horizontally or vertically, and straighten tilted horizons from -45° to +45° with auto-fit or transparent fill.',
    h1: 'Rotate, Flip & Straighten Images Locally in Your Browser',
    subtitle:
      'Fix sideways scans with 90°/180° turns, mirror images horizontally or vertically, and straighten tilted photos with a precision -45° to +45° slider.',
    primaryKeyword: 'rotate image online free',
    secondaryKeywords: ['flip image horizontally vertically', 'straighten tilted photo online', 'batch rotate images browser'],
    primaryActionLabel: 'Apply Rotation & Download',
    examples: [
      {
        label: 'Quick Orientation Fix',
        codeSample: 'Rotate 90° CW / CCW • 180° • Flip H / V',
        useCase: 'Corrects upside-down or sideways phone photos and scanned pages in one click.',
      },
      {
        label: 'Horizon Straightener',
        codeSample: 'Fine Angle: -45° to +45° • Auto-Fit or Transparent',
        useCase: 'Levels crooked architectural shots and document photos with an alignment grid.',
      },
    ],
    faqs: [
      {
        question: 'What is the difference between Auto-Fit and Transparent Fill when straightening?',
        answer:
          'Auto-Fit zooms slightly to crop out empty rotated corners cleanly, while Expand Canvas preserves the entire original frame using transparent (PNG) or custom background fill.',
      },
      {
        question: 'Can I rotate multiple photos at the same time?',
        answer:
          'Yes. Load multiple images to apply the same rotation or flip settings across the batch and export them in one ZIP download.',
      },
    ],
  },

  // CONVERT
  {
    route: '/convert-to-jpg',
    category: 'CONVERT',
    navLabel: 'Convert to JPG',
    shortDesc: 'Batch PNG, WEBP, GIF, BMP & SVG to .jpg',
    iconKey: 'file-image',
    title: 'Convert Image to JPG Online Free — Batch PNG, WEBP, SVG & BMP to JPG | LegalBates',
    description:
      'Batch convert PNG, WEBP, GIF, BMP, and SVG images into universal .jpg files locally in your browser with custom transparency background fill and JPG quality controls.',
    h1: 'Batch Convert PNG, WEBP, GIF, BMP & SVG to JPG',
    subtitle:
      'Turn any image format into high-compatibility .jpg files with a custom background fill color for transparent PNGs/SVGs and adjustable quality.',
    primaryKeyword: 'convert image to jpg online free',
    secondaryKeywords: ['svg webp bmp gif to jpg', 'transparent png to white jpg', 'batch convert to jpg browser'],
    primaryActionLabel: 'Convert to JPG & Download',
    examples: [
      {
        label: 'Transparent PNG / SVG to White JPG',
        codeSample: 'Background Fill: #FFFFFF • Quality: 90%',
        useCase: 'Prevents black background artifacts when converting transparent logos or graphics to JPEG.',
      },
      {
        label: 'Multi-Format Batch Conversion',
        codeSample: 'PNG + WEBP + SVG → Single .ZIP of .JPGs',
        useCase: 'Standardize mixed asset folders into universal JPEG files in seconds.',
      },
    ],
    faqs: [
      {
        question: 'Why does transparent PNG conversion need a background fill color?',
        answer:
          'The JPEG format does not support alpha transparency. Choosing a fill color (white #FFFFFF by default) paints cleanly behind transparent pixels before encoding.',
      },
      {
        question: 'Can I convert SVG vector graphics to high-resolution JPGs?',
        answer:
          'Yes. SVG files are rasterized locally onto an HTML5 Canvas and exported as crisp JPG files with your chosen background fill.',
      },
    ],
  },
  {
    route: '/convert-from-jpg',
    category: 'CONVERT',
    navLabel: 'Convert from JPG',
    shortDesc: 'Batch JPG to PNG, WEBP or multi-page PDF',
    iconKey: 'images',
    title: 'Convert from JPG Online Free — JPG to PNG, WEBP & Multi-Page PDF | LegalBates',
    description:
      'Convert JPG/JPEG photos locally in your browser into lossless PNG, lightweight WEBP, or a formatted multi-page PDF document with customizable margins and quality.',
    h1: 'Convert JPG Images to PNG, WEBP, or Multi-Page PDF',
    subtitle:
      'Batch convert JPEG photos into PNG or WEBP files, or combine multiple JPGs into a single formatted multi-page PDF with custom page margins.',
    primaryKeyword: 'convert from jpg online free',
    secondaryKeywords: ['jpg to png webp browser', 'combine jpgs into multi page pdf', 'offline jpg converter'],
    primaryActionLabel: 'Convert & Download Output',
    examples: [
      {
        label: 'JPG to Lossless PNG / WEBP',
        codeSample: 'Output: PNG or WEBP • Batch ZIP Export',
        useCase: 'Converts JPEGs for web performance (WEBP) or lossless editing pipelines (PNG).',
      },
      {
        label: 'Multi-Page PDF Assembly',
        codeSample: 'US Letter / A4 • Margins: 15mm • Auto-Fit',
        useCase: 'Bundles receipts, scans, and photos into one clean multi-page PDF using jsPDF.',
      },
    ],
    faqs: [
      {
        question: 'How are multiple JPG images arranged when exporting to PDF?',
        answer:
          'Each JPG is placed onto its own cleanly proportioned page in your chosen paper size (US Letter, A4, or Fit to Image) with your selected page margins.',
      },
      {
        question: 'Does converting JPG to WEBP reduce file size?',
        answer:
          'Yes. WEBP typically delivers 25%–40% smaller files than equivalent-quality JPEGs while remaining compatible with all modern browsers.',
      },
    ],
  },
  {
    route: '/html-to-image',
    category: 'CONVERT',
    navLabel: 'HTML to IMAGE',
    shortDesc: 'Live HTML/CSS editor & PNG/JPG screenshot',
    iconKey: 'code',
    title: 'HTML to Image Converter Online — Live HTML/CSS to PNG & JPG | LegalBates',
    description:
      'Write or paste HTML and CSS in a live split-pane editor, preview at Desktop, Tablet, Mobile, or 1200×630 Social Card sizes, and export crisp PNG or JPG images locally.',
    h1: 'Convert Live HTML & CSS to High-Resolution PNG or JPG',
    subtitle:
      'Edit HTML and CSS on the left, preview live responsive viewports on the right, and export pixel-sharp PNG or JPG screenshots directly in your browser.',
    primaryKeyword: 'html to image converter online',
    secondaryKeywords: ['html css to png jpg browser', 'og social card generator html', 'render html snippet to image'],
    primaryActionLabel: 'Export Rendered Image',
    examples: [
      {
        label: 'OpenGraph Social Card',
        codeSample: 'Preset: 1200 × 630 px • 2x Retina PNG',
        useCase: 'Render crisp social sharing cards and marketing graphics straight from HTML/CSS.',
      },
      {
        label: 'Responsive Viewport Captures',
        codeSample: 'Desktop 1200px • Tablet 768px • Mobile 375px',
        useCase: 'Capture clean component snapshots across exact responsive breakpoints.',
      },
    ],
    faqs: [
      {
        question: 'Does the HTML to Image converter send my code to a remote headless browser?',
        answer:
          'No. Rendering runs 100% locally inside your browser using the html-to-image engine so private templates and internal UI mockups stay completely private.',
      },
      {
        question: 'Can I choose between PNG and JPG export?',
        answer:
          'Yes. Export lossless PNG (including 2x Retina pixel density) or compact JPG with adjustable quality.',
      },
    ],
  },

  // SECURITY
  {
    route: '/watermark-image',
    category: 'SECURITY',
    navLabel: 'Watermark IMAGE',
    shortDesc: 'Text or logo overlay, 9-point grid & tiled repeat',
    iconKey: 'stamp',
    title: 'Watermark Image Online Free — Text, Logo & Tiled Diagonal Protection | LegalBates',
    description:
      'Stamp custom text or logo image watermarks onto photos in your browser with opacity, size, rotation, color, 9-point position grid, and Tiled Diagonal Repeat protection.',
    h1: 'Add Text or Logo Watermarks to Images Locally',
    subtitle:
      'Protect photos and visual exhibits with custom text or PNG logo overlays, 9-point placement controls, or full Tiled Diagonal Repeat coverage.',
    primaryKeyword: 'watermark image online free',
    secondaryKeywords: ['add logo watermark to photo', 'tiled diagonal watermark generator', 'batch image watermark browser'],
    primaryActionLabel: 'Apply Watermark & Download',
    examples: [
      {
        label: 'Tiled Diagonal Document Protection',
        codeSample: 'Text: CONFIDENTIAL • Angle: -35° • Tiled Repeat',
        useCase: 'Prevents unauthorized cropping by repeating a subtle watermark across the entire image.',
      },
      {
        label: 'Branded Corner Logo Overlay',
        codeSample: 'Logo PNG • Bottom-Right Anchor • Opacity: 65%',
        useCase: 'Stamps your firm or studio logo consistently across a batch of photos.',
      },
    ],
    faqs: [
      {
        question: 'Can I upload a transparent PNG logo as a watermark?',
        answer:
          'Yes. Switch to Logo Image mode, upload your transparent PNG or SVG logo, and control its scale, opacity, angle, and placement or tiled repeat.',
      },
      {
        question: 'Can I watermark multiple images at once?',
        answer:
          'Yes. Drop a batch of images to apply identical watermark placement and download all protected files automatically in a ZIP archive.',
      },
    ],
  },
  {
    route: '/blur-face',
    category: 'SECURITY',
    navLabel: 'Blur face',
    shortDesc: 'Auto-detect faces, drag boxes & pixelate brush',
    iconKey: 'eye-off',
    title: 'Blur Face in Photo Online Free — Privacy Face & Plate Redactor | LegalBates',
    description:
      'Blur or pixelate faces, license plates, and sensitive text locally in your browser with Auto-Detect Faces, click-and-drag redaction boxes, and a freehand blur/pixelate brush.',
    h1: 'Blur or Pixelate Faces, Plates & Sensitive Details Locally',
    subtitle:
      'Protect identities with browser FaceDetector auto-detection, interactive click-and-drag redaction boxes, and a freehand Gaussian Blur or Pixelate brush.',
    primaryKeyword: 'blur face in photo online free',
    secondaryKeywords: ['pixelate face license plate browser', 'offline image privacy redaction', 'censor sensitive photo details'],
    primaryActionLabel: 'Export Redacted Image',
    examples: [
      {
        label: 'Auto-Detect + Drag Boxes',
        codeSample: 'Mode: Pixelate / Blur • Intensity: 18px',
        useCase: 'Quickly anonymize bystanders, witnesses, and vehicle license plates.',
      },
      {
        label: 'Freehand Privacy Brush',
        codeSample: 'Brush: 36px • Gaussian Blur or Mosaic Pixelate',
        useCase: 'Paint directly over irregular badges, screen reflections, or handwritten notes.',
      },
    ],
    faqs: [
      {
        question: 'Is the blur or pixelation permanently baked into the downloaded image?',
        answer:
          'Yes. The exported PNG or JPG flattens the blurred or pixelated pixels permanently into the image buffer and strips source EXIF metadata.',
      },
      {
        question: 'What happens if my browser does not support the built-in FaceDetector API?',
        answer:
          'The tool displays a clear notice and lets you immediately draw Click-and-Drag Rectangle boxes or paint with the Freehand Blur/Pixelate Brush with zero interruption.',
      },
    ],
  },
];

export const IMAGE_TOOL_ROUTES: ImageToolRoute[] = IMAGE_TOOLS_DEFINITIONS.map((t) => t.route);

export const IMAGE_TOOLS_BY_ROUTE: Record<ImageToolRoute, ImageToolDefinition> =
  IMAGE_TOOLS_DEFINITIONS.reduce(
    (acc, item) => {
      acc[item.route] = item;
      return acc;
    },
    {} as Record<ImageToolRoute, ImageToolDefinition>
  );

export const IMAGE_TOOL_CATEGORY_ORDER: ImageToolCategoryId[] = [
  'OPTIMIZE',
  'CREATE',
  'MODIFY',
  'CONVERT',
  'SECURITY',
];

export const IMAGE_TOOLS_MEGA_MENU_COLUMNS: ImageToolCategoryColumn[] =
  IMAGE_TOOL_CATEGORY_ORDER.map((category) => ({
    category,
    items: IMAGE_TOOLS_DEFINITIONS.filter((tool) => tool.category === category),
  }));

export function isImageToolRoute(path: string): path is ImageToolRoute {
  const clean = (path || '/').replace(/\/+$/, '').toLowerCase();
  return IMAGE_TOOL_ROUTES.includes(clean as ImageToolRoute);
}

export function getImageToolDefinition(path: string): ImageToolDefinition | null {
  const clean = (path || '/').replace(/\/+$/, '').toLowerCase();
  return (IMAGE_TOOLS_BY_ROUTE as Record<string, ImageToolDefinition | undefined>)[clean] || null;
}
