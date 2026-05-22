# frontend-theme-tokens

This package contains design tokens auto-generated (with the exeception of `manual.css` files) from Figma Styleguide V2: https://www.figma.com/file/Uwg1IvlTgvVA2IvX6WLxOd/Styleguide-(V2)?type=design&node-id=13649-4082&mode=design&t=t6ICo1wBVysZJCrK-0

It is generated using the Figma Advanced Variables Export plugin: https://www.figma.com/community/plugin/1260472771849439434/advanced-variable-export-ave

## Usage

Primitives are CSS variables assigned to "raw" values (e.g. hex color codes, font sizes, padding sizes etc). They tend to have names relating to the value such as `--color-blue-v2-strata-blue`.

Theme tokens are what consumers of the `frontend-theme-tokens` use when writing theme compatible styles. Theme tokens are assigned to primitives. To which primitive they are assigned depends on the loaded theme. Theme tokens have semantic names such as `--iui3-color-background-background-default`.

To use theme tokens in your application load `index.css`, `fonts.css`. Next, load the desired corresponding theme file: `vnext-light.css`, `vnext-dark.css`, or `v2.css`. Alternatively, instead of loading a specific theme file, load `themes.css` and attach the desired theme class (`vnext-light`, `vnext-dark`, or `v2`) to your app's container (e.g. the `body` element or `#app` div).

Sample usage (loads v2 theme):

```
import "@impactinc/frontend-theme-tokens/fonts.css";
import "@impactinc/frontend-theme-tokens/index.css";
import "@impactinc/frontend-theme-tokens/v2.css";
```

Note that all theme tokens are namespaced with the prefix `iui3`. They otherwise have the same names as their Figma.

## Contributing

Since the CSS in this project is auto-generated, we don't use regular developer tooling or run regular tests.

To update tokens:

- Missing tokens should be added to the [Figma Styleguide V2](<https://www.figma.com/file/Uwg1IvlTgvVA2IvX6WLxOd/Styleguide-(V2)?type=design&node-id=13649-4082&mode=design&t=t6ICo1wBVysZJCrK-0>)
- Perform an export using the [Figma Advanced Variables Export](https://www.figma.com/community/plugin/1260472771849439434/advanced-variable-export-ave)
- Copy the exported folder into `src`, ensure that the `manual.css` files aren't deleted, and that existing files are updated/replaced as expected

Releases are controlled by changesets. Run `npx changeset` in the monorepo root to create a new release.

### What is `manual.css`?

Certain values aren't supported by Figma's token system, are valid CSS variables (e.g. `box-shadow` values), and are important to the design system. To include these CSS variables in `frontend-theme-tokens` they can be added to the various `manual.css` files with the following procedure:

- Add primitive values to `src/Primitives (VNext)/Mode 1/manual.css` and `src/Primitives (V2)/Value` for VNext and V2 respectively

- Add the corresponding theme tokens to `src/Design Tokens/VNext Light/manual.css`, `src/Design Tokens/VNext Dark/manual.css`,`src/Design Tokens/V2/manual.css`, ensure that each token has the exact same name as is assigned to a valid primitive.
