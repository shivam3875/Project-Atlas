export interface ImportInfo {
  name: string;
  module: string;
}

export interface ExportInfo {
  type: "default" | "named";
  name: string;
}

export interface FunctionInfo {
  name: string;
  parameters: string[];
  isAsync: boolean;
  isExported: boolean;
  returnType: string;
}


// export interface FunctionInfo {
//   name: string;
//   parameters: string[];
//   isAsync: boolean;
//   isExported: boolean;
//   returnType: string;
//   usedFunctions: string[];
// }


export interface ClassInfo {
  name: string;
  methods: string[];
  properties: string[];
  isExported: boolean;
  extends?: string;
}

// // Naye interfaces
// export interface ConstructorInfo {
//   parameters: string[];
// }

// export interface PropertyInfo {
//   name: string;
//   type: string; // JS/TS variables ka type capture karne ke liye
//   isStatic: boolean;
// }

// export interface ClassInfo {
//   name: string;
//   constructors: ConstructorInfo[]; // Alag array constructors ke liye
//   methods: FunctionInfo[];         // Ab FunctionInfo store karega
//   properties: PropertyInfo[];      // Class variables ke liye detailed object
//   isExported: boolean;
//   extends?: string;
// }


export interface ReactComponentInfo {
  name: string;
  props: string[];
  hooksUsed: string[];
  jsxElements: string[];
}

export interface RouteInfo {
  method: string;
  path: string;
  handlerName: string;
  middlewareNames: string[];
}

export interface FileAnalysis {
  path: string;
  imports: ImportInfo[];
  exports: ExportInfo[];
  functions: FunctionInfo[];
  classes: ClassInfo[];
  reactComponents: ReactComponentInfo[];
  routes: RouteInfo[];
}