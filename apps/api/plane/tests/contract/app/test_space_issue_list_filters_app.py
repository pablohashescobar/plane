# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Contract tests for the public board issue list filters.

The public board offers the board-level filters (state, priority, labels, ...)
but ignores filters on subscribers, mentions and intake status.
"""

from uuid import uuid4

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from plane.db.models import (
    DeployBoard,
    Intake,
    IntakeIssue,
    Issue,
    IssueMention,
    IssueSubscriber,
    Project,
    State,
)

LIST_URL = "/api/public/anchor/{anchor}/issues/"


@pytest.fixture
def setup(db, workspace, create_user):
    project = Project.objects.create(name="PUB", identifier="PUB", workspace=workspace, created_by=create_user)
    state = State.objects.create(name="Todo", project=project, workspace=workspace, group="backlog", default=True)
    tagged = Issue.objects.create(
        name="Tagged", workspace=workspace, project=project, state=state, created_by=create_user, priority="high"
    )
    plain = Issue.objects.create(
        name="Plain", workspace=workspace, project=project, state=state, created_by=create_user, priority="low"
    )
    IssueSubscriber.objects.create(issue=tagged, subscriber=create_user, project=project, workspace=workspace)
    IssueMention.objects.create(issue=tagged, mention=create_user, project=project, workspace=workspace)
    intake = Intake.objects.create(name="Intake", project=project, workspace=workspace)
    IntakeIssue.objects.create(intake=intake, issue=tagged, status=1, project=project, workspace=workspace)
    board = DeployBoard.objects.create(
        workspace=workspace,
        project=project,
        entity_name="project",
        entity_identifier=project.id,
        anchor=uuid4().hex,
    )
    return {"board": board, "user": create_user, "tagged": tagged, "plain": plain}


def _issue_ids(response):
    assert response.status_code == status.HTTP_200_OK, response.content
    return {str(issue["id"]) for issue in response.json()["results"]}


@pytest.mark.contract
@pytest.mark.django_db
class TestPublicBoardIssueListFilters:
    @pytest.mark.parametrize("param", ["subscriber", "mentions"])
    def test_user_filters_are_ignored(self, setup, param):
        response = APIClient().get(LIST_URL.format(anchor=setup["board"].anchor), {param: str(setup["user"].id)})
        assert _issue_ids(response) == {str(setup["tagged"].id), str(setup["plain"].id)}

    @pytest.mark.parametrize("param", ["intake_status", "inbox_status"])
    def test_intake_filters_are_ignored(self, setup, param):
        response = APIClient().get(LIST_URL.format(anchor=setup["board"].anchor), {param: "1"})
        assert _issue_ids(response) == {str(setup["tagged"].id), str(setup["plain"].id)}

    def test_board_filters_still_apply(self, setup):
        response = APIClient().get(LIST_URL.format(anchor=setup["board"].anchor), {"priority": "high"})
        assert _issue_ids(response) == {str(setup["tagged"].id)}
