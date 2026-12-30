export const sectionize = (root) => {
  const children = [];
  let section;
  let subsection;

  for (const node of root.children) {
    if (node.type === 'mdxjsEsm') {
      children.push(node);
      continue;
    }

    const isJsx = node.type === 'mdxJsxFlowElement';
    const level = node.type === 'element' ? node.tagName : isJsx ? node.name : '';
    if (level === 'h1') {
      section = undefined;
      subsection = undefined;
    }

    if ((level === 'h2' || level === 'h3') && (isJsx || typeof node.properties?.id === 'string')) {
      const id = isJsx ? node.attributes.find((attribute) => attribute.name === 'id') : undefined;
      const wrapper = isJsx
        ? {
            type: 'mdxJsxFlowElement',
            name: 'section',
            attributes: [...(id ? [id] : []), { type: 'mdxJsxAttribute', name: 'data-mdx-section', value: '' }],
            children: [{ ...node, attributes: node.attributes.filter((attribute) => attribute.name !== 'id') }],
          }
        : {
            type: 'element',
            tagName: 'section',
            properties: { id: node.properties.id, 'data-mdx-section': '' },
            children: [{ ...node, properties: { ...node.properties, 'data-section-heading': 'true' } }],
          };

      if (level === 'h2') {
        children.push(wrapper);
        section = wrapper;
        subsection = undefined;
      } else {
        (section?.children ?? children).push(wrapper);
        subsection = wrapper;
      }
      continue;
    }

    (subsection?.children ?? section?.children ?? children).push(node);
  }

  return { type: 'root', children };
};

export const sectionizeMdx = ({ sourceFormat }) =>
  sourceFormat === 'mdx'
    ? {
        name: 'sectionize-mdx',
        after: (root, context) => context.replaceNode(root, sectionize(root)),
      }
    : null;
