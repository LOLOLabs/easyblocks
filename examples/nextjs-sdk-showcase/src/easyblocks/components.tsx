"use client";
import { AlertAction } from "@/easyblocks/components/AlertAction/AlertAction";
import { BannerCard } from "@/easyblocks/components/BannerCard/BannerCard";
import { BannerSection } from "@/easyblocks/components/BannerSection/BannerSection";
import { Link } from "@/easyblocks/components/Link/Link";
import { ProductCard } from "@/easyblocks/components/ProductCard/ProductCard";
import { VimeoPlayer } from "@/easyblocks/components/VimeoPlayer/VimeoPlayer";
import { CoverCard } from "./components/BannerCard/CoverCard/CoverCard";
import { Button } from "./components/Button/Button";
import { ButtonGroup } from "./components/ButtonGroup/ButtonGroup";
import { Code } from "./components/Code/Code";
import { ExternalDataSection } from "./components/ExternalDataSection/ExternalDataSection";
import { FeatureListSection } from "./components/FeatureListSection/FeatureListSection";
import { Grid } from "./components/Grid/Grid";
import { Image } from "./components/Image/Image";
import { RootSectionStack } from "./components/RootSectionStack/RootSectionStack";
import { SimpleBanner } from "./components/SimpleBanner/SimpleBanner";
import { SolidColor } from "./components/SolidColor/SolidColor";
import { Stack } from "./components/Stack/Stack";
import { TextLink } from "./components/TextLink/TextLink";
import { TwoCards } from "./components/TwoCards/TwoCards";
import { Video } from "./components/Video/Video";

const components = {
  ProductCard,
  Link,
  AlertAction,
  ProductPage: RootSectionStack,
  StandardPage: RootSectionStack,
  ButtonGroup,
  Button,
  Image,
  Video,
  Stack,
  Grid,
  TwoCards,
  SolidColor,
  CoverCard,
  BannerCard,
  BannerSection,
  VimeoPlayer,
  TextLink,
  SimpleBanner,
  Code,
  FeatureListSection,
  ExternalDataSection,
};

export { components, components as easyblocksComponents };
