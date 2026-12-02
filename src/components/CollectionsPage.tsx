import type { Route } from '../domain/route';
import { useDocumentMetadata } from '../i18n/document';
import { CollectionAtlas } from './CollectionAtlas';
import { ReaderHeader } from './ReaderHeader';
import './atlas-timeline.css';

/**
 * The 访碑 entry, rendered directly at the root address and at `#/collections`.
 *
 * It deliberately does not mount the chronology: the atlas needs neither the
 * dynasty ordering nor the scroll listener nor any article prose. The shared
 * collection component keeps the place list, objects and map usable on its own.
 */
export function CollectionsPage({ route }: { route: Route }) {
  useDocumentMetadata(route);
  return <div className="atlas-reader">
    <ReaderHeader active="collections" />
    <CollectionAtlas />
  </div>;
}

export default CollectionsPage;
