/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  IMAGE_TOOLS_BY_ROUTE,
  type ImageToolRoute,
} from '../../data/imageToolsRegistry';
import { ImageToolShell } from './ImageToolShell';
import { CompressImageTool } from './CompressImageTool';
import { UpscaleImageTool } from './UpscaleImageTool';
import { RemoveBackgroundTool } from './RemoveBackgroundTool';
import { MemeGeneratorTool } from './MemeGeneratorTool';
import { PhotoEditorTool } from './PhotoEditorTool';
import { ResizeImageTool } from './ResizeImageTool';
import { CropImageTool } from './CropImageTool';
import { RotateImageTool } from './RotateImageTool';
import { ConvertToJpgTool } from './ConvertToJpgTool';
import { ConvertFromJpgTool } from './ConvertFromJpgTool';
import { HtmlToImageTool } from './HtmlToImageTool';
import { WatermarkImageTool } from './WatermarkImageTool';
import { BlurFaceTool } from './BlurFaceTool';

interface ImageToolsWorkspaceRouterProps {
  route: ImageToolRoute;
  onNavigateToRoute: (route: string) => void;
}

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
      {renderToolWorkspace()}
    </ImageToolShell>
  );
};
