import { KpiCard } from '../styles/kpi.styles';
import { KpiGrid } from '../styles/kpiGrid.styles';
import { ColumnsGrid, ColumnStack, SrOnly } from '../styles/layout.styles';
import { SectionCard } from '../styles/sections.styles';
import {
  SkeletonGrid,
  SkeletonItem,
  SkeletonLabel,
  SkeletonLine,
  SkeletonNum,
  SkeletonTitle,
} from '../styles/skeleton.styles';

export function FollowupSkeleton() {
  return (
    <SkeletonGrid role="status" aria-busy="true">
      <SrOnly>Загружаем сводку…</SrOnly>
      <KpiGrid aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <KpiCard key={index} className="rf-metric">
            <SkeletonNum />
            <SkeletonLabel />
          </KpiCard>
        ))}
      </KpiGrid>
      <ColumnsGrid aria-hidden="true">
        <ColumnStack>
          {[0, 1].map((panel) => (
            <SectionCard key={panel} as="div">
              <SkeletonTitle />
              {[0, 1].map((item) => (
                <SkeletonItem key={item}>
                  <SkeletonLine $size="lg" />
                  <SkeletonLine $size="md" />
                  <SkeletonLine $size="sm" />
                </SkeletonItem>
              ))}
            </SectionCard>
          ))}
        </ColumnStack>
        <ColumnStack>
          <SectionCard as="div">
            <SkeletonTitle />
            {[0, 1].map((item) => (
              <SkeletonItem key={item}>
                <SkeletonLine $size="sm" />
                <SkeletonLine $size="lg" />
                <SkeletonLine $size="md" />
              </SkeletonItem>
            ))}
          </SectionCard>
        </ColumnStack>
      </ColumnsGrid>
    </SkeletonGrid>
  );
}
