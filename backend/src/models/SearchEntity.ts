import { Schema, model, Document, Types } from "mongoose";
import type { SearchEntityType } from "../search/models/SearchEntity";

export interface ISearchEntity extends Document {
  projectId: Types.ObjectId;
  entityId: string;
  entityType: SearchEntityType;
  title: string;
  keywords: string[];
  featureId: string | null;
  relatedEntities: string[];
  metadata: Record<string, any>;
}

const SearchEntitySchema = new Schema<ISearchEntity>({
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  entityId: { type: String, required: true },
  entityType: { type: String, required: true },
  title: { type: String, required: true },
  keywords: { type: [String], default: [] },
  featureId: { type: String, default: null },
  relatedEntities: { type: [String], default: [] },
  metadata: { type: Schema.Types.Mixed, default: {} },
});

SearchEntitySchema.index({ projectId: 1, entityId: 1 }, { unique: true });
SearchEntitySchema.index({ projectId: 1, keywords: 1 }); // critical for search speed
SearchEntitySchema.index({ projectId: 1, title: "text" }); // text search support

export default model<ISearchEntity>("SearchEntity", SearchEntitySchema);