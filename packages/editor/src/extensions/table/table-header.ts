import { TableHeader as TiptapTableHeader } from "@tiptap/extension-table";
import { colorAttribute } from "../../lib/colors";

export const TableHeader = TiptapTableHeader.extend({
  addAttributes() {
    return {
      colspan: {
        default: 1,
      },
      rowspan: {
        default: 1,
      },
      colwidth: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const colwidth = element.getAttribute("colwidth");
          const value = colwidth
            ? colwidth
                .split(",")
                .map((item: string) => Number.parseInt(item, 10))
            : null;

          return value;
        },
      },
      style: {
        default: null,
      },
      color: colorAttribute("color", "data-color"),
    };
  },
});

export default TableHeader;
