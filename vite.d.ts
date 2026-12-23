/** Puts the kit's styles in a CSS layer of their own, so that Tailwind's utilities and your other layers win over them. */
export declare function solidKitLayer(name?: string): { name: string; enforce: "pre"; transform(code: string, id: string): { code: string; map: null } | undefined };
/** Remove built-in Solid Kit styles when the application supplies its own CSS. */
export declare function solidKitUnstyled(): ReturnType<typeof solidKitLayer>;
