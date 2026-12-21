import { Compass } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Layout';

export function NotFoundPage({ what = 'page' }: { what?: string }) {
  useDocumentTitle('Not found');
  return (
    <Container narrow className="py-16">
      <EmptyState
        icon={<Compass size={22} weight="duotone" />}
        title={`We couldn’t find that ${what}`}
        description="It may have moved or been taken down. Search the Help Center, or ask us directly."
        action={
          <>
            <Button asChild variant="primary">
              <Link to="/">Go to the Help Center</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/requests/new">Submit a request</Link>
            </Button>
          </>
        }
      />
    </Container>
  );
}
