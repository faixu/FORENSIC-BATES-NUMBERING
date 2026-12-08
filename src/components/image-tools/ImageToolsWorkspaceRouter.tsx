/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import {
  IMAGE_TOOLS_BY_ROUTE,
  type ImageToolRoute,
} from '../../data/imageToolsRegistry';
import { ImageToolShell } from './ImageToolShell';

const CompressImageTool = lazy(() =>
  import('./CompressImageTool').then((m) => ({ default: m.CompressImageTool }))
);
const UpscaleImageTool = lazy(() =>
  import('./UpscaleImageTool').then((m) => ({ default: m.UpscaleImageTool }))
);
const RemoveBackgroundTool = lazy(() =>
  import('./RemoveBackgroundTool').then((m) => ({ default: m.RemoveBackgroundTool }))
);
const MemeGeneratorTool = lazy(() =>
  import('./MemeGeneratorTool').then((m) => ({ default: m.MemeGeneratorTool }))
);
const PhotoEditorTool = lazy(() =>
  import('./PhotoEditorTool').then((m) => ({ default: m.PhotoEditorTool }))
);
const ResizeImageTool = lazy(() =>
  import('./ResizeImageTool').then((m) => ({ default: m.ResizeImageTool }))
);
const CropImageTool = lazy(() =>
  import('./CropImageTool').then((m) => ({ default: m.CropImageTool }))
);
const RotateImageTool = lazy(() =>
  import('./RotateImageTool').then((m) => ({ default: m.RotateImageTool }))
);
const ConvertToJpgTool = lazy(() =>
  import('./ConvertToJpgTool').then((m) => ({ default: m.ConvertToJpgTool }))
);
const ConvertFromJpgTool = lazy(() =>
  import('./ConvertFromJpgTool').then((m) => ({ default: m.ConvertFromJpgTool }))
);
const HtmlToImageTool = lazy(() =>
  import('./HtmlToImageTool').then((m) => ({ default: m.HtmlToImageTool }))
);
const WatermarkImageTool = lazy(() =>
  import('./WatermarkImageTool').then((m) => ({ default: m.WatermarkImageTool }))
);
const BlurFaceTool = lazy(() =>
  import('./BlurFaceTool').then((m) => ({ default: m.BlurFaceTool }))
);

interface ImageToolsWorkspaceRouterProps {
  route: ImageToolRoute;
  onNavigateToRoute: (route: string) => void;
}

const ToolLoadingFallback = () => (
  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
    Loading client-side image engine...
  </div>
);

export const ImageToolsWorkspaceRouter: React.FC<ImageToolsWorkspaceRouterProps> = ({
  route,
  onNavigateToRoute,
}) => {
  const toolDef = IMAGE_TOOLS_BY_ROUTE[route];

  const renderToolWorkspace = () => {
    switch (route) {
      case '/compress-image':
        return <CompressImageTool />;
      case '/upscale-image':
        return <UpscaleImageTool />;
      case '/remove-background':
        return <RemoveBackgroundTool />;
      case '/meme-generator':
        return <MemeGeneratorTool />;
      case '/photo-editor':
        return <PhotoEditorTool />;
      case '/resize-image':
        return <ResizeImageTool />;
      case '/crop-image':
        return <CropImageTool />;
      case '/rotate-image':
        return <RotateImageTool />;
      case '/convert-to-jpg':
        return <ConvertToJpgTool />;
      case '/convert-from-jpg':
        return <ConvertFromJpgTool />;
      case '/html-to-image':
        return <HtmlToImageTool />;
      case '/watermark-image':
        return <WatermarkImageTool />;
      case '/blur-face':
        return <BlurFaceTool />;
      default:
        return <CompressImageTool />;
    }
  };

  return (
    <ImageToolShell tool={toolDef} onNavigateToRoute={onNavigateToRoute}>
      <Suspense fallback={<ToolLoadingFallback />}>{renderToolWorkspace()}</Suspense>
    </ImageToolShell>
  );
};
