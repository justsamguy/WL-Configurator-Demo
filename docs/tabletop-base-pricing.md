# Tabletop and base pricing

- `data/designs.json` prices are tabletop-only. The previously included $600 Squared base has been removed from every model/design baseline, including Custom's numeric baseline.
- Design cards retain complete-table starting prices: tabletop price plus the standard Squared base price from `data/legs.json`. `displayPrice` is display-only; `data-price` remains the tabletop amount.
- The calculator adds the selected leg price once, using the existing support-count/waterfall multiplier. Other options and separately quoted items are unchanged.
- Selecting `leg-none` disables height cards and custom-height controls, bypasses height validation, and removes height surcharges. The remembered height remains in canonical state/URLs so switching back to legs restores it.
- Summary/export dimension descriptions and PDF overall dimensions omit height for `leg-none`; orthographic views omit the legs and overall-height annotation. Tabletop thickness remains a separate technical specification.
- Existing shipping/crate estimates and waterfall geometry calculations are not changed by this pricing adjustment.

Sam confirmed desks should retain their lower baseline while using the same design uplifts: River/Encased Slab start at $4,250, Slab at $4,750 (+$500), and Encasement at $5,250 (+$1,000), including the standard $600 base. Custom retains its $4,250 numeric baseline plus separately quoted design details.
