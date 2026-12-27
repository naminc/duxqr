import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for(const route of ['/','/scanner/','/vi/studio/']){
  test('checks accessibility rules on '+route,async ({page,browserName})=>{
    test.skip(browserName!=='chromium','The accessibility audit runs in Chromium.');
    await page.goto(route);
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(result.violations.map(({id,nodes})=>({id,targets:nodes.map(node=>node.target)}))).toEqual([]);
  });
}
