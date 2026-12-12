# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""The project advance analytics work-items chart only reads cycles and modules
that belong to the URL's workspace and project.
"""

from datetime import date, datetime, timezone
from uuid import uuid4

import pytest
from rest_framework import status

from plane.db.models import Cycle, Module, Project, ProjectMember, Workspace, WorkspaceMember

CHART_URL = "/api/workspaces/{slug}/projects/{project_id}/advance-analytics-charts/?type=work-items"

START = datetime(2024, 1, 1, tzinfo=timezone.utc)
END = datetime(2024, 1, 3, tzinfo=timezone.utc)


def _project(workspace, user, name):
    project = Project.objects.create(
        name=name, identifier=uuid4().hex[:5].upper(), workspace=workspace, created_by=user
    )
    ProjectMember.objects.create(project=project, member=user, workspace=workspace, role=20)
    return project


def _cycle(project):
    return Cycle.objects.create(
        name="C",
        project=project,
        workspace=project.workspace,
        owned_by=project.created_by,
        start_date=START,
        end_date=END,
    )


def _module(project):
    return Module.objects.create(
        name="M",
        project=project,
        workspace=project.workspace,
        start_date=date(2024, 1, 1),
        target_date=date(2024, 1, 3),
    )


@pytest.fixture
def setup(db, workspace, create_user):
    project = _project(workspace, create_user, "Own")
    sibling = _project(workspace, create_user, "Sibling")
    other_workspace = Workspace.objects.create(name="Other", owner=create_user, slug=f"other-{uuid4().hex[:8]}")
    WorkspaceMember.objects.create(workspace=other_workspace, member=create_user, role=20)
    foreign = _project(other_workspace, create_user, "Foreign")
    return {"project": project, "sibling": sibling, "foreign": foreign}


def _get(client, workspace, project, **params):
    url = CHART_URL.format(slug=workspace.slug, project_id=project.id)
    query = "".join(f"&{key}={value}" for key, value in params.items())
    return client.get(url + query)


EXPECTED_KEYS = ["2024-01-01", "2024-01-02", "2024-01-03"]


@pytest.mark.contract
@pytest.mark.django_db
@pytest.mark.parametrize("param, factory", [("cycle_id", _cycle), ("module_id", _module)])
class TestProjectAnalyticsChartScope:
    def test_own_project_object_returns_its_range(self, session_client, workspace, setup, param, factory):
        obj = factory(setup["project"])
        response = _get(session_client, workspace, setup["project"], **{param: obj.id})
        assert response.status_code == status.HTTP_200_OK
        assert [row["key"] for row in response.data["data"]] == EXPECTED_KEYS

    @pytest.mark.parametrize("owner", ["sibling", "foreign"])
    def test_object_outside_url_project_is_ignored(self, session_client, workspace, setup, param, factory, owner):
        obj = factory(setup[owner])
        response = _get(session_client, workspace, setup["project"], **{param: obj.id})
        assert response.status_code == status.HTTP_200_OK
        assert response.data["data"] == []
